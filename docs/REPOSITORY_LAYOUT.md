# Repository layout

This is a high-level map of the repository. The backend and frontend READMEs document their internal structures in more detail: [backend](../backend/README.md#project-structure) and [frontend](../frontend/README.md#project-structure).

```text
temporary-road-closures/
├── backend/                  # FastAPI backend service
│   ├── app/                  # API, core, models, schemas, and services
│   ├── tests/                # Backend tests
│   ├── docker-compose.yml    # Backend development services
│   ├── requirements.txt      # Python dependencies
│   └── README.md             # Backend setup and development guide
├── frontend/                 # Next.js web application
│   ├── app/                  # Next.js App Router pages and layouts
│   ├── components/           # React UI components
│   ├── context/              # Application state
│   ├── services/             # API and routing clients
│   ├── public/               # Static assets
│   ├── package.json          # Dependencies and scripts
│   └── README.md             # Frontend setup and development guide
├── docs/                     # Project, API, setup, and deployment documentation
├── LICENSE                   # GNU AGPL v3.0 license
└── README.md                 # Project entry point
```

For a quick local run, see [Getting started locally](GETTING_STARTED.md). For system relationships and technology choices, see [Architecture and technology](ARCHITECTURE.md).