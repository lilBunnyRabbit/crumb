import { version } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', event.locals.lang ?? 'en')
	});
	// SvelteKit sends this with page data only. The service worker needs it with everything it saves.
	response.headers.set('x-sveltekit-version', version);
	return response;
};
