import { env } from 'cloudflare:workers';
import { apiError } from '#lib/server/api.ts';
import { logIn, logOut } from '#lib/server/owner.ts';
import type { RequestHandler } from './$types';

/** For the site's own login page, not part of the public API. */
export const POST: RequestHandler = async ({ request, cookies }) => {
	const { success } = await env.LOGIN_LIMIT.limit({
		key: request.headers.get('cf-connecting-ip') ?? 'unknown'
	});
	if (!success) return apiError(429, 'too_many_logins', 'Too many tries. Wait a minute.');
	const body: unknown = await request.json().catch(() => null);
	const password =
		typeof body === 'object' && body && 'password' in body ? String(body.password) : '';
	if (!(await logIn(password, cookies))) {
		return apiError(401, 'wrong_password', 'The password is wrong.');
	}
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = ({ cookies }) => {
	logOut(cookies);
	return new Response(null, { status: 204 });
};
