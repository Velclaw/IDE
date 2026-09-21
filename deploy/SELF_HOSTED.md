# Self-hosted IDE

The IDE is mounted at:

- `https://velclaw.cfd/ide`

Traffic flow:

```text
browser
  -> velclaw.cfd:443
  -> Traefik
  -> PathPrefix(/ide)
  -> StripPrefix(/ide)
  -> velclaw-ide:3000
```

Nuxt keeps `NUXT_APP_BASE_URL=/ide/` so browser-generated API and asset URLs remain under the public `/ide` prefix. Traefik strips that prefix only at the container boundary.

## Requirements

- A running Velclaw self-hosted stack exposing the external Docker network `velclaw-runtime`.
- DNS for `velclaw.cfd` pointing at that host.
- Ports 80/443 reachable for Traefik and ACME.
- A PostgreSQL database available through `DATABASE_URL`.
- BuildKit/Docker Compose with BuildKit secret support.

## Build and run

From this repository:

```bash
cp .env.example .env
# set DATABASE_URL and the required Better Auth / application secrets

docker compose -f deploy/docker-compose.selfhosted.yml build
docker compose -f deploy/docker-compose.selfhosted.yml up -d
```

The database URL is supplied to the image build through a BuildKit secret and is not copied into the resulting image. Runtime credentials remain in the deployment environment.

## Verification

On the host:

```bash
docker compose -f deploy/docker-compose.selfhosted.yml ps
curl -I https://velclaw.cfd/ide/
curl -I https://velclaw.cfd/ide/favicon.svg
```

Do not mark the deployment live until the host, DNS, TLS certificate and application health have all been verified.
