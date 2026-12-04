# Project overview

Temporary Road Closures is a web application and API for reporting and distributing information about temporary road closures. It is part of the OpenStreetMap ecosystem and is intended to help community members share closure information and help navigation applications account for closures.

## What the project provides

- A web interface for viewing and reporting closure information.
- An API for submitting and querying closures.
- Geospatial storage and queries using PostgreSQL and PostGIS.
- OpenLR location referencing for exchanging location information across map providers.
- Closure-aware routing integration.

See the [live application](https://closures.osm.ch/), its [user documentation](https://closures.osm.ch/docs), and the [interactive API reference](https://closures.osm.ch/api/v1/docs).

## Components

- [`frontend/`](../frontend/README.md) contains the Next.js web application, including closure reporting, mapping, and routing interfaces.
- [`backend/`](../backend/README.md) contains the FastAPI service and its database integration.
- [`docs/CLOSURE_AWARE_ROUTING.md`](CLOSURE_AWARE_ROUTING.md) describes the closure-aware routing API.

For technical details, see [architecture and technology](ARCHITECTURE.md). For setup, use the [backend](../backend/README.md) and [frontend](../frontend/README.md) guides; for production deployment, see the [deployment guide](DEPLOYMENT.md).

## Who it is for

- **Community members** can report temporary closures and help other road users.
- **Navigation applications and integrators** can query closure data and use location references such as OpenLR.
- **Contributors and operators** can develop, deploy, and maintain the application using the component guides and deployment documentation.

## Example uses

- A commuter checks a route that accounts for an active construction closure.
- A local resident reports an unexpected road closure for other users.
- A public agency or other data provider shares planned closure information through the API.
- A navigation application consumes closure data and location references for its own map data.

For details on current behavior and limitations, consult the linked component and API documentation rather than treating these examples as guarantees of service coverage or availability.