import { dev, version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';
import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_AGE, LANGUAGES, readLanguage } from '#lib/language.ts';
import type { SavedRecipe } from '#lib/recipe.ts';

/** Pages point at the app files of one build, so both are kept per build and replaced together. */
const APP_CACHE = `crumb-app-${version}`;
const PAGE_CACHE = `crumb-pages-${version}`;
const PHOTO_CACHE = 'crumb-photos';

const TOO_SLOW = 3_000;
const OFFLINE_PAGE = '/offline';
const RECIPES = '/offline/recipes.json';

const appFiles = new Set(
	[...immutable, ...assets].map(({ path }) => new URL(path, self.registration.scope).pathname)
);

interface SavedPage {
	path: string;
	/** Changes whenever the page has to be saved again. */
	revision: string;
}

/** Without cookies, so that saving a page in one language does not switch the device to it. */
async function fetchToSave(address: string): Promise<Response> {
	const response = await fetch(address, { credentials: 'omit', cache: 'no-store' });
	if (response.headers.get('x-sveltekit-version') !== version) {
		throw new Error(`${address} is from another version of the app`);
	}
	return response;
}

function addresses(path: string): string[] {
	const data = `${path === '/' ? '' : path}/__data.json`;
	return LANGUAGES.flatMap((lang) => [`${path}?lang=${lang}`, `${data}?lang=${lang}`]);
}

async function savePage(pages: Cache, path: string): Promise<boolean> {
	const saved = await Promise.all(
		addresses(path).map(async (address) => ({ address, response: await fetchToSave(address) }))
	);
	if (!saved.every(({ response }) => response.ok)) return false;
	await Promise.all(saved.map(({ address, response }) => pages.put(address, response)));
	return true;
}

/** Saves a photo unless it is there already. The photo behind an address never changes. */
async function savePhoto(address: string): Promise<void> {
	const photos = await caches.open(PHOTO_CACHE);
	if (await photos.match(address)) return;
	const outside = new URL(address, self.location.origin).origin !== self.location.origin;
	const response = await fetch(address, {
		credentials: 'omit',
		referrerPolicy: 'no-referrer',
		mode: outside ? 'no-cors' : 'same-origin'
	});
	if (response.ok || response.type === 'opaque') await photos.put(address, response);
}

async function thumbnailsOn(pages: Cache, path: string): Promise<string[]> {
	const html = await (await pages.match(addresses(path)[0]))?.text();
	const ids = html?.matchAll(/\/images\/([\w-]+)(?:\.webp|\/thumb\.webp)/g) ?? [];
	return [...new Set([...ids].map(([, id]) => `/images/${id}/thumb.webp`))];
}

/** Brings the saved pages up to date. Only what changed since the last time is fetched. */
async function savePages(): Promise<void> {
	const pages = await caches.open(PAGE_CACHE);
	const response = await fetchToSave(RECIPES);
	if (!response.ok) throw new Error(`The list of recipes answered ${response.status}`);
	const recipes: SavedRecipe[] = await response.json();
	const wanted: SavedPage[] = [
		{ path: OFFLINE_PAGE, revision: '' },
		...recipes.map(({ slug, revision }) => ({
			path: `/recipes/${slug}`,
			revision: String(revision)
		})),
		{ path: '/', revision: JSON.stringify(recipes) }
	];

	const before: SavedPage[] = (await (await pages.match(RECIPES))?.json()) ?? [];
	const removed = before.filter(({ path }) => !wanted.some((page) => page.path === path));
	await Promise.all(
		removed.flatMap(({ path }) => addresses(path)).map((address) => pages.delete(address))
	);

	let saved = before.filter((page) => !removed.includes(page));
	for (const page of wanted) {
		if (saved.some(({ path, revision }) => path === page.path && revision === page.revision)) {
			continue;
		}
		if (!(await savePage(pages, page.path))) continue;
		const photos = await Promise.allSettled((await thumbnailsOn(pages, page.path)).map(savePhoto));
		// Left out of the list, so the next visit tries this page again.
		if (photos.some(({ status }) => status === 'rejected')) continue;
		saved = [...saved.filter(({ path }) => path !== page.path), page];
		// After each page, because the browser may stop the worker halfway.
		await pages.put(RECIPES, Response.json(saved));
	}
	const covers = recipes.flatMap(({ outsideCover }) => outsideCover ?? []);
	await Promise.allSettled(covers.map(savePhoto));
}

let saving: Promise<void> | undefined;

function save(): Promise<void> {
	saving ??= savePages().finally(() => (saving = undefined));
	return saving;
}

/** The language of the page asked for. A choice made offline is remembered like the server does it. */
async function pageLanguage(url: URL) {
	const chosen = readLanguage(url.searchParams.get('lang'));
	if (chosen) {
		await self.cookieStore?.set({
			name: LANGUAGE_COOKIE,
			value: chosen,
			expires: Date.now() + LANGUAGE_COOKIE_AGE * 1000,
			sameSite: 'lax'
		});
		return chosen;
	}
	return readLanguage((await self.cookieStore?.get(LANGUAGE_COOKIE))?.value) ?? 'en';
}

async function answerPage(
	request: Request,
	url: URL,
	network: Promise<Response>
): Promise<Response> {
	const slow = new Promise<undefined>((resolve) => setTimeout(resolve, TOO_SLOW));
	const fresh = await Promise.race([network, slow]).catch(() => undefined);
	if (fresh) return fresh;

	const pages = await caches.open(PAGE_CACHE);
	const lang = await pageLanguage(url);
	const path = url.pathname.replace(/(.)\/$/, '$1');
	const saved = await pages.match(`${path}?lang=${lang}`);
	if (saved) return saved;
	return network.catch(async (error) => {
		// Data that is not saved fails, and then the app opens the page itself, which ends up here.
		const offline =
			request.mode === 'navigate' && (await pages.match(`${OFFLINE_PAGE}?lang=${lang}`));
		if (offline) return offline;
		throw error;
	});
}

async function answerPhoto(event: FetchEvent, url: URL): Promise<Response> {
	const photos = await caches.open(PHOTO_CACHE);
	const outside = url.origin !== self.location.origin;
	const key = outside ? url.href : url.pathname;
	const saved = await photos.match(key);
	// An outside address can get another photo, so that copy is replaced each time. One of ours cannot.
	if (saved && !outside) return saved;
	try {
		const response = await fetch(event.request);
		if (response.ok || response.type === 'opaque') {
			event.waitUntil(photos.put(key, response.clone()).catch(() => {}));
		}
		return response;
	} catch (error) {
		const instead = saved ?? (await photos.match(key.replace(/\.webp$/, '/thumb.webp')));
		if (instead) return instead;
		throw error;
	}
}

async function answerAppFile(request: Request, url: URL): Promise<Response> {
	const app = await caches.open(APP_CACHE);
	return (await app.match(url.pathname)) ?? fetch(request);
}

if (!dev) {
	self.addEventListener('install', (event) => {
		event.waitUntil(
			(async () => {
				const app = await caches.open(APP_CACHE);
				await Promise.all([app.addAll([...appFiles]), save()]);
				// Open pages go on with the code they have loaded: nothing reloads them.
				await self.skipWaiting();
			})()
		);
	});

	self.addEventListener('activate', (event) => {
		event.waitUntil(
			(async () => {
				const current = [APP_CACHE, PAGE_CACHE, PHOTO_CACHE];
				const names = await caches.keys();
				await Promise.all(
					names.filter((name) => !current.includes(name)).map((name) => caches.delete(name))
				);
				await self.clients.claim();
			})()
		);
	});

	self.addEventListener('fetch', (event) => {
		const { request } = event;
		const url = new URL(request.url);
		if (request.method !== 'GET' || request.headers.has('authorization')) return;

		if (url.origin !== self.location.origin) {
			if (request.destination === 'image') event.respondWith(answerPhoto(event, url));
			return;
		}
		if (url.pathname.startsWith('/api/')) return;
		if (appFiles.has(url.pathname)) {
			event.respondWith(answerAppFile(request, url));
		} else if (url.pathname.startsWith('/images/')) {
			event.respondWith(answerPhoto(event, url));
		} else if (url.pathname === '/_app/version.json') {
			// Tells a page from before an update that its files are gone, so it opens the next page anew.
			event.respondWith(fetch(request).catch(() => Response.json({ version })));
		} else if (request.mode === 'navigate' || url.pathname.endsWith('/__data.json')) {
			const network = fetch(request);
			event.respondWith(answerPage(request, url, network));
			if (url.searchParams.has('q')) return;
			event.waitUntil(network.then(save).catch(() => self.registration.update().catch(() => {})));
		}
	});
}
