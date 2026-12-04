# Project overview

Temporary Road Closures provides a web application and API for recording and distributing information about temporary road closures. The project is intended for community members who report closures and for applications that use closure data, including OpenStreetMap-based navigation tools.

## What the project provides

- A web interface for viewing and reporting closure information.
- An API for submitting and querying closures.
- Geospatial storage and queries using PostgreSQL and PostGIS.
- OpenLR location referencing for exchanging location information across map providers.
- Closure-aware routing integration.

See the [live application](https://closures.osm.ch/), its [user documentation](https://closures.osm.ch/docs), and the [interactive API reference](https://closures.osm.ch/api/v1/docs).

## Components

- [`frontend/`](../frontend/README.md) contains the Next.js web application.
- [`backend/`](../backend/README.md) contains the FastAPI service and its database integration.
- [`docs/CLOSURE_AWARE_ROUTING.md`](CLOSURE_AWARE_ROUTING.md) describes the closure-aware routing API.

## Architecture

The frontend communicates with the backend API. The backend stores closure data in PostgreSQL with PostGIS and provides spatial queries and integrations used by clients. Routing requests use Valhalla and closure data to calculate routes that account for relevant closures.

For component-level setup and implementation details, use the backend and frontend READMEs linked above. For deployment, see the [deployment guide](DEPLOYMENT.md).
