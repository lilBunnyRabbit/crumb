# crumb

Public recipe site with a JSON API. SvelteKit on Cloudflare Workers, recipes in D1, photos in R2. The API contract is in [`openapi.yaml`](./openapi.yaml).

## Run it

Needs Bun for packages and scripts, and Node 22.19 or newer underneath: Cloudflare's tools refuse to load `cloudflare.config.ts` on the Bun runtime.

```sh
bun install
cp .env.example .env
bun run db:migrate:local
bun run dev
```

Links in API answers use `PUBLIC_BASE_URL` from `cloudflare.config.ts`: `http://localhost:5173` in development mode, the live site otherwise. To try the built Worker with local links:

```sh
bun run build --mode development
bun run preview --port 5173 --strictPort
```

`bun run check`, `bun run lint` and `bun run test` cover types, formatting and unit tests.

## Photos

`POST /api/v1/images` takes the raw bytes of a PNG, JPEG or WebP and answers with public links to two WebP copies, up to 1536 px and 480 px wide. The original is not kept. Upload to the built Worker, as described above: API writes fail in `bun run dev` on Node 22.

```sh
curl -X POST http://localhost:5173/api/v1/images -H "Authorization: Bearer local-dev-token" -H "Content-Type: image/jpeg" --data-binary @cake.jpg
```

A recipe shows uploaded photos in three places: the cover (`imageUrl` with the returned `url`), the `gallery` list, and a step, written into its text as `!alt text{imageId}`. A gallery photo with a `sectionId` sits with that section, the others at the end of the page. Saving fails with `422` when an image does not exist.

Locally the photos live in `.cloudflare/state`, apart from the live bucket. The local image simulator ignores the quality settings, so file sizes differ from the live site. Cloudflare's free plan covers 5,000 image versions a month, which is about 2,500 uploads. After that uploads answer `503 image_quota_exceeded` until the next month.

## Deploy

1. `bunx cf d1 create` a database named `crumb` and put its ID in `cloudflare.config.ts` and in the `db:migrate:local` script in `package.json`.
2. `bunx cf d1 migrations apply <database-id>` runs against the remote database.
3. `bunx cf r2 buckets create --name crumb-images`. Keep public access off: the Worker serves the photos. Image transformations must be available on the account; nothing else needs setup.
4. `bun run build`, then `bunx cf deploy --secrets-file <file>` with a long random `RECIPE_WRITE_TOKEN` in that file. Replacing the token revokes the old one.

## Roll back

Deploy the previous commit. Leave the `images` table and the `crumb-images` bucket alone: older versions ignore them, and the photo links work again once the newer version is back. Until then those links answer 404.

Versions before photos in recipes (API 1.2.0 and older) still show recipes saved by this one, but print photo markers in steps as text, leave out the gallery, and refuse to edit those recipes with `422 unknown field "imageAlt"`. Nothing is lost: it all works again once this version is back.
