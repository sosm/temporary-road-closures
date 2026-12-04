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
