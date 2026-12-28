import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_AGE, readLanguage } from '#lib/language.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ url, cookies, locals }) => {
	const chosen = readLanguage(url.searchParams.get('lang'));
	const remembered = chosen ?? readLanguage(cookies.get(LANGUAGE_COOKIE));
	if (remembered) {
		// Readable by the service worker, which answers in this language when there is no connection.
		// Set again on every visit, because a browser may keep one that the worker wrote for a week only.
		cookies.set(LANGUAGE_COOKIE, remembered, {
			path: '/',
			maxAge: LANGUAGE_COOKIE_AGE,
			httpOnly: false
		});
	}
	const lang = remembered ?? 'en';
	locals.lang = lang;
	return { lang };
};
