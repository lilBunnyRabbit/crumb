# crumb

**Live site: [crumb.lilbunnyrabbit.workers.dev](https://crumb.lilbunnyrabbit.workers.dev)**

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

## Languages

English is the main text. A recipe can carry a Slovenian translation in `translations.sl`, text only: amounts always come from the English recipe. Whatever is not translated shows in English, and changing an English text drops its translation until a new one is sent. API answers list what is left in `missingTranslations`.

`?lang=sl` or `?lang=en` picks the language and a cookie remembers it on that device. A recipe without a translation shows no switch and stays in English, buttons included.

Button and label texts, plural forms and unit names are in `src/lib/messages.ts`. To add a language, add it to `src/lib/language.ts`; the type checker then asks for its texts. Add it to `openapi.yaml` too.

## Versions

Every edit keeps the recipe as it was in `recipe_revisions`. An edit with `newVersion` also starts a new version, with a few words on what changed. Edits without it, such as a typo, belong to the current version, and an older version shows the last of them.

Older versions are at `/recipes/<slug>/versions/<n>`, public but not saved for offline and not in the search. Restoring one adds a new version with its content. A cooking note remembers which version was cooked.

## Shopping list

A recipe with several sections gets one list with the same ingredient added up, matched by its English name. So "butter" and "unsalted butter" stay two lines. Tap water is left out. A note shows only when every use of the ingredient has one. The print button can add the list on a page of its own at the end.

## Cooking notes

The owner logs in at `/login` with `OWNER_PASSWORD` and can then rate recipes and write notes. There are no accounts. The login is a signed, `HttpOnly` cookie that lasts a year; a new password logs every device out.

Notes are private, so they are never part of a page, which the service worker would save. The browser gets them from `/api/v1/notes`, keeps a copy in `localStorage` and sends what was written offline once there is a connection. When two devices change the same note, the last one sent wins.

`NOTES_READ_TOKEN` lets an assistant read the notes and nothing else.

## Offline

The site installs as an app: in Chrome from the address bar, on an iPhone with Share > Add to Home Screen. The service worker in `src/service-worker/` saves the app files, the home page and every recipe on it in all languages, with thumbnails. A full photo is saved once it was open. It works in the built site only, not in `bun run dev`.

A page always comes from the network first. The saved copy shows when there is no connection or no answer within three seconds. After each online visit the worker compares recipe revisions from `/offline/recipes.json`, a route for the worker and not part of the public API, and saves again what changed. `/api/` is never saved.

A new version saves everything again under its own name, then removes the old copies. An open page notices the new version when it comes back to the front, and once an hour. It then reloads by itself, or with the next page when someone is cooking, running a timer or writing.

## Deploy

1. `bunx cf d1 create` a database named `crumb` and put its ID in `cloudflare.config.ts` and in the `db:migrate:local` script in `package.json`.
2. `bunx cf d1 migrations apply <database-id>` runs against the remote database.
3. `bunx cf r2 buckets create --name crumb-images`. Keep public access off: the Worker serves the photos. Image transformations must be available on the account; nothing else needs setup.
4. `bun run build`, then `bunx cf deploy --secrets-file <file>` with long random values for `RECIPE_WRITE_TOKEN`, `OWNER_PASSWORD` and `NOTES_READ_TOKEN` in that file. Replacing one revokes the old one.

## Roll back

Deploy the previous commit. Leave the `images` table and the `crumb-images` bucket alone: older versions ignore them, and the photo links work again once the newer version is back. Until then those links answer 404.

Versions before recipe versions (API 1.5.0 and older) still edit recipes, but do not keep the one before the edit. Notes written in this version are refused with `422 unknown field "version"` and wait on the device until this version is back.

Versions before translations (API 1.3.0 and older) show every recipe in English and refuse to edit translated ones with `422 unknown field "translations"`. Nothing is lost.

Versions before photos in recipes (API 1.2.0 and older) still show recipes saved by this one, but print photo markers in steps as text, leave out the gallery, and refuse to edit those recipes with `422 unknown field "imageAlt"`. Nothing is lost: it all works again once this version is back.

## License

[MIT](./LICENSE). The fonts in `src/lib/assets/fonts/` keep their own SIL Open Font License, included next to them.
