# Getting started locally

This guide gives a short path to run the application locally. For component-specific prerequisites, configuration options, and troubleshooting, follow the [backend setup guide](../backend/README.md) and [frontend setup guide](../frontend/README.md).

## Prerequisites

- Git
- Docker and Docker Compose for the backend and its supporting services
- Node.js 26 or higher and npm (or another supported package manager) for the frontend

## 1. Clone the repository

```bash
git clone https://github.com/sosm/temporary-road-closures.git
cd temporary-road-closures
```

## 2. Start the backend

In a terminal:

```bash
cd backend
cp .env.example .env
docker compose up -d
```

If your Docker installation uses the legacy standalone command, use `docker-compose` in place of `docker compose`. Follow the [backend README](../backend/README.md) for database initialization, environment configuration, migrations, and current testing instructions.

## 3. Start the frontend

In another terminal, from the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env.local` with the backend URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Then start the development server:

```bash
npm run dev
```

See the [frontend README](../frontend/README.md) for other environment variables and development commands.

## 4. Open the services

- Frontend: <http://localhost:3000>
- Backend API: <http://localhost:8000>
- Interactive API documentation: <http://localhost:8000/api/v1/docs>

Check that the backend is responding with:

```bash
curl http://localhost:8000/health
```

For production setup, see the [deployment guide](DEPLOYMENT.md).