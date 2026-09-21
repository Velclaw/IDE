# Self-hosted IDE

The public mount is `https://velclaw.cfd/ide`.

## Traffic path

```text
browser
  -> velclaw.cfd:443
  -> Velclaw Traefik
  -> PathPrefix(/ide)
  -> StripPrefix(/ide)
  -> velclaw-ide:3000
```

Nuxt keeps `NUXT_APP_BASE_URL=/ide/` so browser-generated API and asset URLs stay below the public `/ide` prefix. Traefik strips that prefix only at the container boundary.

## Requirements

- A running Velclaw self-hosted stack exposing the external Docker network `velclaw-runtime`.
- DNS for `velclaw.cfd` pointing at the runtime host.
- Ports 80/443 reachable for Traefik and ACME.
- PostgreSQL available through `DATABASE_URL`.
- Docker BuildKit / Compose with secret mounts.

## Configuration

Create `.env` from `.env.example` and provide the IDE's required application/auth/database secrets.

The build reads `DATABASE_URL` from the host environment for the BuildKit secret. Export it before building:

```bash
export DATABASE_URL='postgresql://...'
docker compose -f deploy/docker-compose.selfhosted.yml build
docker compose -f deploy/docker-compose.selfhosted.yml up -d
```

Do not commit the database URL or other secrets.

## Verification

```bash
docker compose -f deploy/docker-compose.selfhosted.yml ps
curl -I https://velclaw.cfd/ide/
curl -I https://velclaw.cfd/ide/favicon.svg
```

A repository configuration is not proof of a live deployment. Mark the IDE live only after the host, DNS, TLS and application responses have been verified.
