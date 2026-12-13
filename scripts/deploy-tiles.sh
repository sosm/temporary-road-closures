#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
archive=$(realpath "${1:?Usage: bash scripts/deploy-tiles.sh RELEASE.tar}")
route=${VALHALLA_SMOKE_ROUTE:?Set VALHALLA_SMOKE_ROUTE to a Valhalla route request JSON}
[[ -f "$archive" && -f "$archive.sha256" ]] || {
    echo "Bundle and adjacent .sha256 file are required" >&2; exit 1;
}
command -v jq >/dev/null
command -v flock >/dev/null
jq -e '.locations | length >= 2' <<< "$route" >/dev/null

data=$(realpath ./valhalla_data)
mkdir -p "$data/releases"
exec 9>"$data/.deployment.lock"
flock -n 9 || { echo "Another deployment is running" >&2; exit 1; }
[[ -L "$data/current" && -d "$data/current" ]] || {
    echo "Migrate the existing graph to valhalla_data/current first; see docs/DEPLOYMENT.md" >&2
    exit 1
}
previous=$(readlink "$data/current")
releases_dir=$(realpath "$data/releases")
previous_dir=$(realpath "$data/current")
[[ "$(dirname "$previous_dir")" == "$releases_dir" ]] || {
    echo "Current release must resolve to a directory directly inside $releases_dir" >&2
    exit 1
}
read -r expected_hash expected_name < "$archive.sha256"
[[ "$expected_hash" =~ ^[0-9a-f]{64}$ && "$expected_name" == "$(basename "$archive")" ]] || {
    echo "Invalid bundle checksum file" >&2; exit 1;
}
actual_hash=$(sha256sum "$archive" | cut -d' ' -f1)
[[ "$actual_hash" == "$expected_hash" ]] || {
    echo "Bundle checksum mismatch" >&2; exit 1;
}

release=$(mktemp -d "$releases_dir/release.XXXXXXXX")
chmod 0755 "$release"
echo "Unpacking trusted bundle to $release"
tar --no-same-owner -xf "$archive" -C "$release"
for file in valhalla_tiles.tar valhalla.json admins.sqlite timezones.sqlite; do
    [[ -s "$release/$file" ]] || { echo "Missing or empty $file" >&2; exit 1; }
done
[[ $(cat "$release/valhalla-image.txt") == ghcr.io/valhalla/valhalla-scripted:3.9.3 ]] || {
    echo "Bundle image version does not match the production image" >&2; exit 1;
}

compose=(docker compose --env-file .env.prod -f docker-compose.prod.yml)
switch_to() {
    local link="$data/.current.$$"
    ln -s "$1" "$link"
    mv -Tf "$link" "$data/current"
}
rollback() {
    echo "Deployment failed; restoring $previous" >&2
    "${compose[@]}" stop valhalla || true
    if switch_to "$previous" && "${compose[@]}" up -d --no-deps valhalla; then
        echo "Previous release restarted; verify its health" >&2
    else
        echo "Rollback failed; manual intervention required" >&2
    fi
}

"${compose[@]}" stop valhalla
trap rollback EXIT
switch_to "releases/$(basename "$release")"
"${compose[@]}" up -d --no-deps valhalla

healthy=false
for attempt in {1..100}; do
    if "${compose[@]}" exec -T valhalla curl -fsS http://localhost:8002/status >/dev/null &&
       "${compose[@]}" exec -T valhalla curl -fsS -G http://localhost:8002/route \
           --data-urlencode "json=$route" |
           jq -e '.trip.status == 0 and (.trip.legs | length > 0)' >/dev/null; then
        healthy=true
        break
    fi
    sleep 3
done
[[ "$healthy" == true ]] || { echo "Health or route check failed" >&2; exit 1; }
trap - EXIT
echo "Deployed $release; previous release remains at $previous"

for candidate in "$releases_dir"/*; do
    [[ -d "$candidate" && ! -L "$candidate" ]] || continue
    name=${candidate##*/}
    [[ "$name" == legacy || "$name" =~ ^release\.[[:alnum:]]{8}$ ]] || continue
    [[ "$candidate" != "$release" && "$candidate" != "$previous_dir" ]] || continue
    echo "Removing old release $candidate"
    rm -r -- "$candidate" || {
        echo "Failed to remove old release $candidate; the new release remains active" >&2
        exit 1
    }
done
