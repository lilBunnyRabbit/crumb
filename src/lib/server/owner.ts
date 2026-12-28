import { env } from 'cloudflare:workers';
import type { Cookies } from '@sveltejs/kit';
import { bearerToken, apiError } from './api.ts';
import { createSession, isSame, isSession, SESSION_AGE } from './session.ts';

const COOKIE = 'crumb_owner';

export async function logIn(password: string, cookies: Cookies): Promise<boolean> {
	if (!env.OWNER_PASSWORD || !(await isSame(password, env.OWNER_PASSWORD))) return false;
	cookies.set(COOKIE, await createSession(env.OWNER_PASSWORD), {
		path: '/',
		maxAge: SESSION_AGE,
		httpOnly: true,
		sameSite: 'strict'
	});
	return true;
}

export function logOut(cookies: Cookies): void {
	cookies.delete(COOKIE, { path: '/', httpOnly: true, sameSite: 'strict' });
}

const refused = () => apiError(401, 'unauthorized', 'Cooking notes are private.');

export async function requireOwner(cookies: Cookies): Promise<Response | null> {
	return (await isSession(cookies.get(COOKIE), env.OWNER_PASSWORD)) ? null : refused();
}

/** The owner in the browser, or an assistant with the token that can only read notes. */
export async function requireNoteReader(
	cookies: Cookies,
	request: Request
): Promise<Response | null> {
	const token = bearerToken(request);
	if (token === undefined) return requireOwner(cookies);
	return env.NOTES_READ_TOKEN && (await isSame(token, env.NOTES_READ_TOKEN)) ? null : refused();
}
