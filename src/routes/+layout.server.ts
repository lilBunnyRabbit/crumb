import { readLanguage } from '#lib/language.ts';
import type { LayoutServerLoad } from './$types';

const COOKIE = 'crumb-lang';
const YEAR = 365 * 24 * 60 * 60;

export const load: LayoutServerLoad = ({ url, cookies, locals }) => {
	const chosen = readLanguage(url.searchParams.get('lang'));
	if (chosen) cookies.set(COOKIE, chosen, { path: '/', maxAge: YEAR });
	const lang = chosen ?? readLanguage(cookies.get(COOKIE)) ?? 'en';
	locals.lang = lang;
	return { lang };
};
