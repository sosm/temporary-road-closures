# Architecture and technology

This page gives a high-level orientation to the system. For implementation details and current configuration, refer to the [backend README](../backend/README.md), [frontend README](../frontend/README.md), and [deployment guide](DEPLOYMENT.md).

## System architecture

```text
┌────────────────────┐       ┌────────────────────────┐
│ Next.js web client │ ◄────►│ FastAPI backend        │
│ maps and forms     │       │ API and application    │
└────────────────────┘       └───────────┬────────────┘
                                           │
                                ┌──────────▼───────────┐
                                │ PostgreSQL + PostGIS │
                                └──────────────────────┘

                   Routing and location-reference integrations
                         (Valhalla and OpenLR)
```

The frontend communicates with the backend API. The backend stores closure data and provides API and spatial-query functionality. Routing requests and location-reference processing use external or supporting integrations; see the component documentation for the current implementation and its coverage.

## Main technologies

- **Frontend:** Next.js, React, TypeScript, and Leaflet-based mapping.
- **API:** FastAPI and Python.
- **Data storage:** PostgreSQL with PostGIS for geospatial data and queries.
- **Location referencing:** OpenLR.
- **Routing:** Valhalla integration.
- **Development and deployment:** Docker Compose and repository deployment scripts.

Technology versions and exact configuration can change; consult the component READMEs and dependency files for current requirements.

## Component responsibilities

- **Frontend:** presents closure information, supports reporting workflows, and provides routing-related interfaces. See the [frontend README](../frontend/README.md).
- **Backend:** exposes the API and handles closure data, authentication, and geospatial operations. See the [backend README](../backend/README.md).
- **Database:** stores closure and related application data; PostGIS supports spatial operations.
- **Integrations:** OpenLR supports map-agnostic location references, and Valhalla is used for routing functionality. See the [closure-aware routing API guide](CLOSURE_AWARE_ROUTING.md).

## Related documentation

- [Project overview](PROJECT_OVERVIEW.md)
- [Backend setup and development](../backend/README.md)
- [Frontend setup and development](../frontend/README.md)
- [Deployment](DEPLOYMENT.md)