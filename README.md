# crumb

Public recipe site with a JSON API. SvelteKit on Cloudflare Workers, recipes in D1. The API contract is in [`openapi.yaml`](./openapi.yaml).

## Run it

Needs Bun for packages and scripts, and Node 22.19 or newer underneath: Cloudflare's tools refuse to load `cloudflare.config.ts` on the Bun runtime.

```sh
bun install
cp .env.example .env
bun run db:migrate:local
bun run dev
```

`bun run check`, `bun run lint` and `bun run test` cover types, formatting and unit tests.

## Deploy

1. `bunx cf d1 create` a database named `crumb` and put its ID in `cloudflare.config.ts` and in the `db:migrate:local` script in `package.json`.
2. `bunx cf d1 migrations apply <database-id>` runs against the remote database.
3. `bun run build`, then `bunx cf deploy --secrets-file <file>` with a long random `RECIPE_WRITE_TOKEN` in that file. Replacing the token revokes the old one.
