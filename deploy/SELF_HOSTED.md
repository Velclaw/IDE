# Self-hosted IDE

The IDE is mounted at `https://${VELCLAW_PUBLIC_DOMAIN}/ide` by the existing Velclaw self-hosted edge stack. The default domain is `velclaw.cfd`.

## Architecture

```text
browser
  -> Velclaw host :443
  -> Traefik (velclaw-runtime)
  -> Host(${VELCLAW_PUBLIC_DOMAIN}) + PathPrefix(/ide)
  -> StripPrefix(/ide)
  -> velclaw-ide:3000
  -> Nuxt app.baseURL=/ide/
```

The main `Velclaw/VELCLAW` self-hosted stack owns Traefik, ports 80/443, the `velclaw-runtime` network, and the ACME certificate resolver. The IDE compose file intentionally does not publish host ports or start a second reverse proxy. This keeps one first-party edge and one shared runtime network.

Nuxt supports subpath deployment through `app.baseURL` / `NUXT_APP_BASE_URL`; the runtime uses `/ide/` so browser routes and generated assets remain under the public prefix. urlNuxt baseURL documentationhttps://nuxt.com/docs/4.x/api/nuxt-config

## Requirements

- The Velclaw self-hosted stack is running on the same Docker host.
- The host has the external Docker network `velclaw-runtime`.
- `VELCLAW_PUBLIC_DOMAIN` resolves to that host; default: `velclaw.cfd`.
- Traefik owns ports 80/443 and the `letsencrypt` certificate resolver.
- PostgreSQL is reachable through `DATABASE_URL`.
- Docker Compose supports BuildKit build secrets.

Traefik's ACME HTTP challenge requires the public host to be reachable on port 80 and the domain DNS record to point at that host. urlTraefik ACME HTTP challenge documentationhttps://doc.traefik.io/traefik/v3.4/user-guides/docker-compose/acme-http/

## Configuration

Create `deploy/.env` from the example:

```bash
cp deploy/.env.example deploy/.env
```

Set the shared Velclaw host values in the IDE environment:

```dotenv
VELCLAW_PUBLIC_DOMAIN=velclaw.cfd
VELCLAW_PUBLIC_SCHEME=https
VELCLAW_TRAEFIK_ENTRYPOINT=websecure
VELCLAW_TLS_ENABLED=true
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
```

The Compose build secret is sourced from the host `DATABASE_URL` variable, not from the container's `env_file`. Export it before building:

```bash
export DATABASE_URL='postgresql://...'
docker compose -f deploy/docker-compose.selfhosted.yml config
docker compose -f deploy/docker-compose.selfhosted.yml build
docker compose -f deploy/docker-compose.selfhosted.yml up -d
```

Docker Compose supports environment-backed build secrets specifically for this purpose. urlDocker Compose secrets documentationhttps://docs.docker.com/compose/how-tos/use-secrets/

Do not commit `deploy/.env`, database credentials, auth secrets, GitHub tokens, or webhook secrets.

## Verification

Run on the host:

```bash
docker network inspect velclaw-runtime
docker compose -f deploy/docker-compose.selfhosted.yml ps
docker compose -f deploy/docker-compose.selfhosted.yml logs --tail=100 velclaw-ide

curl -fsS -I https://velclaw.cfd/ide/
curl -fsS -I https://velclaw.cfd/ide/favicon.svg
curl -fsS https://velclaw.cfd/ide/api/health
```

Expected traffic is:

```text
200/3xx https://velclaw.cfd/ide/
200 https://velclaw.cfd/ide/favicon.svg
healthy /api/health response through the /ide mount
```

If `/ide` returns the main Velclaw application instead of the IDE, inspect Traefik routing and confirm the IDE router priority is present. The IDE router uses priority `100` specifically so the `/ide` path wins over the root-host router.

A repository configuration is not proof of a live deployment. The IDE is live only after the actual host, DNS, TLS certificate, Docker network, container health, and HTTPS responses have been verified.
