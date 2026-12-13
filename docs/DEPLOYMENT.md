# Deployment

Production deployment uses Docker Compose and the repository's deployment scripts. The instructions below are a starting point; review the production configuration for the environment you are deploying to before running it.

## Prerequisites

- A Linux host with Docker and Docker Compose installed.
- DNS records configured for the service's domains.
- Production environment values prepared in `.env.prod`.
- SSL certificates configured for the domains. See the [SSL certificate setup guide](SSL_CERTIFICATE_SETUP.md).

## Deploy

From the repository root:

```bash
git clone https://github.com/sosm/temporary-road-closures.git
cd temporary-road-closures
cp .env.prod.example .env.prod
```

Edit `.env.prod` with values appropriate for your deployment, then run:

```bash
./scripts/deploy_prod.sh
```

Review the production Docker Compose configuration and deployment script for the services and settings they apply.

## Verify

Check the service status:

```bash
docker-compose -f docker-compose.prod.yml ps
```

Then check the frontend and API health endpoints using the domain names configured for your deployment. The API provides a health endpoint at `/health`.

For certificate issuance, renewal, and troubleshooting, follow the [SSL certificate setup guide](SSL_CERTIFICATE_SETUP.md).

## Updating Valhalla tiles

The builder and routing server can be different machines. Both need Docker;
the routing host also needs Docker Compose, `flock`, `jq`, `tar`, and
`sha256sum`. Build and serve with the same Valhalla image version. Transfer
bundles over a trusted channel: the checksum detects corruption, not
malicious content. Only unpack bundles from trusted sources.

On the build host, provision a current planet at `PLANET_DIR/planet.osm.pbf`
and a region `.poly` file (for example the Geofabrik DACH polygon). Allow
space for the planet, its update temporary files, the extract, the graph and
the release archive, plus ample RAM for the chosen graph and concurrency.
For a planet-scale graph, first check the host's available resources.
Use absolute paths and avoid spaces in the build directory path.
Extracts use Osmium's `smart` strategy with complete multipolygon and boundary
relations for admin data; boundary relations can make the extract much larger
than the polygon, so allow additional disk space and time.

```bash
export PLANET_DIR=/srv/osm
export POLYGON_FILE=/srv/osm/regions/dach.poly
export BUILD_DIR=/srv/valhalla-build
export RELEASE_NAME=dach-2026-12-06
export BUILD_THREADS=4
export REGION_MODE=extract
export UPDATE_PLANET=true  # false when the planet is maintained separately
docker compose -f docker-compose.valhalla-builder.yml build
docker compose -f docker-compose.valhalla-builder.yml run --rm valhalla-builder
```

The planet update needs write permission in `PLANET_DIR`; the builder runs as
root. All other planet writers must take the same exclusive
`PLANET_DIR/.valhalla-planet.lock` lock, including when `UPDATE_PLANET=false`.
The builder holds it through extraction so it reads a stable planet snapshot.
If an external updater cannot use this lock, stop it until extraction finishes.
The output is `BUILD_DIR/$RELEASE_NAME.tar` and its `.sha256` file. The
`build.*` directory is retained for diagnosis; remove it manually after
checking the bundle. Rebuilds can take substantial time and space. Schedule
the command on the build host only after a manual end-to-end run succeeds.
Set `REGION_MODE=planet` to build directly from the planet instead of a
polygon; no polygon is needed. This holds the planet lock throughout the
build, which can take much longer and require considerably more resources.

Before deploying this version of `docker-compose.prod.yml` for the first time,
migrate the existing production graph while Valhalla is stopped. Back up
`valhalla_data` first. Move its existing contents into
`valhalla_data/releases/legacy`, preserving their layout, and create
`valhalla_data/current -> releases/legacy`. Then start Valhalla with the new
Compose configuration and verify both `/status` and a route. Do not remove the
legacy release until the new setup has been verified. This migration is
required because the production service now reads from `current`.

For example, after stopping Valhalla and backing up the directory, and only
if `current` and `releases` do not already exist:

```bash
mkdir -p valhalla_data/releases/legacy
find valhalla_data -mindepth 1 -maxdepth 1 ! -name releases \
  -exec mv -t valhalla_data/releases/legacy -- {} +
ln -s releases/legacy valhalla_data/current
```

Transfer both bundle files to the routing host. From the repository root, set
a route request with points known to be routable within the chosen region:

```bash
export VALHALLA_SMOKE_ROUTE='{"locations":[{"lat":47.3769,"lon":8.5417},{"lat":47.3780,"lon":8.5430}],"costing":"auto"}'
bash bash scripts/deploy-tiles.sh /path/to/dach-2026-12-06.tar
```

The script stages the release, stops Valhalla, switches the link, and checks
health and routing. On failure it attempts to restore the previous release.
The API may be unavailable briefly during the restart. The previous release
is retained for manual rollback. Check service logs and verify the restored
service if rollback is reported. The generated configuration is based on the
builder's defaults: review any existing custom Valhalla settings before
switching. Keep deployment and ordinary Compose operations coordinated; the
deployment lock only protects against another copy of this script.
