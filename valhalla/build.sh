#!/usr/bin/env bash
set -euo pipefail

planet=/planet/planet.osm.pbf 
polygon=/region/region.poly
name=${RELEASE_NAME:?RELEASE_NAME is required}
threads=${BUILD_THREADS:-4}
region_mode=${REGION_MODE:-extract}

[[ "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || {
    echo "Invalid release name: $name" >&2; exit 1;
}
[[ "$threads" =~ ^[1-9][0-9]*$ ]] || {
    echo "BUILD_THREADS must be a positive integer" >&2; exit 1;
}
[[ -r "$planet" ]] || {
    echo "Planet is missing or unreadable" >&2; exit 1;
}
exec 8>/custom_files/.valhalla-build.lock
flock -n 8 || { echo "Another build is using this build directory" >&2; exit 1; }
[[ ! -e "/custom_files/$name.tar" && ! -e "/custom_files/$name.tar.sha256" ]] || {
    echo "Release already exists: $name" >&2; exit 1;
}

# All processes that update the planet must use this lock.
exec 9>/planet/.valhalla-planet.lock
flock -n 9 || { echo "Planet is already in use" >&2; exit 1; }

case "${UPDATE_PLANET:-false}" in
    true)
        # Exit 1 means partial progress or a network failure, not success.
	# We retry a max of 100 times if we can't completely update and then fail
        caught_up=false
        for attempt in {1..100}; do
            status=0
            /opt/osm-tools/bin/pyosmium-up-to-date -s 3000 "$planet" || status=$?
            if [[ "$status" -eq 0 ]]; then caught_up=true; break; fi
            if [[ "$status" -ne 1 ]]; then exit "$status"; fi
            echo "Planet update incomplete status $status (attempt $attempt); retrying" >&2
            sleep 10
        done
        [[ "$caught_up" == true ]] || {
            echo "Planet update did not reach the replication head" >&2; exit 1;
        }
        ;;
    false) ;;
    *) echo "UPDATE_PLANET must be true or false" >&2; exit 1 ;;
esac

stage=$(mktemp -d /custom_files/build.XXXXXXXX)
chmod 755 "$stage"
echo "Building in $stage"
cp /config/valhalla.json "$stage/valhalla.json"
case "$region_mode" in
    extract)
        [[ -s "$polygon" ]] || { echo "A nonempty polygon is required" >&2; exit 1; }
        osmium extract --strategy smart --option types=multipolygon,boundary --polygon "$polygon" \
            --output "$stage/region.osm.pbf" "$planet"
        sha256sum "$polygon" | cut -d' ' -f1 > "$stage/polygon.sha256"
        ;;
    planet)
        ln -s "$planet" "$stage/region.osm.pbf"
        printf '%s\n' 'not applicable' > "$stage/polygon.sha256"
        ;;
    *) echo "REGION_MODE must be extract or planet" >&2; exit 1 ;;
esac
osmium fileinfo --json "$planet" > "$stage/planet-info.json"
printf '%s\n' "$region_mode" > "$stage/region-mode.txt"
if [[ "$region_mode" == extract ]]; then flock -u 9; fi

env \
    LD_LIBRARY_PATH="$LD_LIBRARY_PATH" \
    path_extension="$(basename "$stage")" \
    server_threads="$threads" \
    serve_tiles=False build_admins=True build_time_zones=True \
    build_tar=True force_rebuild=False use_default_speeds_config=False \
    /valhalla/scripts/docker-entrypoint.sh build_tiles
# use the provided config in the bundle
cp /config/valhalla.json "$stage/valhalla.json"

if [[ "$region_mode" == planet ]]; then flock -u 9; fi

for file in valhalla_tiles.tar valhalla.json admins.sqlite timezones.sqlite; do
    [[ -s "$stage/$file" ]] || { echo "Missing or empty $file" >&2; exit 1; }
done
printf '%s\n' 'ghcr.io/valhalla/valhalla-scripted:3.9.3' > "$stage/valhalla-image.txt"
date -u +%FT%TZ > "$stage/built-at.txt"
tar -C "$stage" -cf "/custom_files/$name.tar.partial" \
    valhalla_tiles.tar valhalla.json admins.sqlite timezones.sqlite \
    planet-info.json polygon.sha256 region-mode.txt valhalla-image.txt built-at.txt
mv "/custom_files/$name.tar.partial" "/custom_files/$name.tar"
(cd /custom_files && sha256sum "$name.tar" > "$name.tar.sha256")
echo "Created /custom_files/$name.tar and /custom_files/$name.tar.sha256"

for candidate in /custom_files/build.*; do
    [[ -d "$candidate" && ! -L "$candidate" ]] || continue
    [[ "${candidate##*/}" =~ ^build\.[[:alnum:]]{8}$ ]] || continue
    echo "Removing build directory $candidate"
    rm -r -- "$candidate" || {
        echo "Failed to remove build directory $candidate; the bundle remains available" >&2
        exit 1
    }
done
