# Temporary Road Closures

Temporary Road Closures is a web application and API for reporting and distributing information about temporary road closures. The project is part of the OpenStreetMap ecosystem.

- **Web application:** [closures.osm.ch](https://closures.osm.ch/)
- **API documentation:** [Interactive API reference](https://api.closures.osm.ch/api/v1/docs)
- **Source code:** [sosm/temporary-road-closures](https://github.com/sosm/temporary-road-closures)

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md) — purpose, components, and example uses.
- [Architecture and technology](docs/ARCHITECTURE.md) — system shape and main technologies.
- [Repository layout](docs/REPOSITORY_LAYOUT.md) — directory map and component links.
- [Getting started locally](docs/GETTING_STARTED.md) — quick local setup and service URLs.
- [Importing data](docs/IMPORT_DATA_FORMAT.md)
- [Project history and community](docs/PROJECT_HISTORY.md) — GSoC context, community links, and acknowledgments.
- [Deployment](docs/DEPLOYMENT.md)
- [Contributing code and documentation](docs/CONTRIBUTING.md)
- [Closure-aware routing API](docs/CLOSURE_AWARE_ROUTING.md)
- [OpenStreetMap OAuth setup](docs/OSM_OAUTH_SETUP.md)
- [SSL certificate setup](docs/SSL_CERTIFICATE_SETUP.md)
- [GSoC 2025 low prio features](docs/GSOC_2025_FEATURES_CHANGELOG.md)
- [GSoC 2026 final report](docs/GSOC_2026_FINAL_REPORT.md)

The application also provides [user documentation](https://closures.osm.ch/docs). For component-specific development instructions, see the [backend README](backend/README.md) and [frontend README](frontend/README.md).

## Run locally

The backend and frontend have separate setup instructions:

- [Backend setup](backend/README.md)
- [Frontend setup](frontend/README.md)
- [Quick local setup](docs/GETTING_STARTED.md)

## Repository layout

- `backend/` — FastAPI API and database integration
- `frontend/` — Next.js web application
- `docs/` — project, architecture, deployment, integration, and setup documentation

For the fuller directory map, see [Repository layout](docs/REPOSITORY_LAYOUT.md).

## Contributing

Contributions to the code and documentation are welcome. See the [contribution guide](docs/CONTRIBUTING.md). To report a bug or request a feature, use [GitHub Issues](https://github.com/sosm/temporary-road-closures/issues); for discussion, use [GitHub Discussions](https://github.com/sosm/temporary-road-closures/discussions).

## License

This project is licensed under the [GNU Affero General Public License v3.0](LICENSE).