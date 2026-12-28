const encoder = new TextEncoder();

export const SESSION_AGE = 365 * 24 * 60 * 60;

/** Takes the same time wherever the texts differ, so an answer's speed gives nothing away. */
export async function isSame(given: string, expected: string): Promise<boolean> {
	const digest = async (text: string) =>
		new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
	const [a, b] = await Promise.all([digest(given), digest(expected)]);
	return a.reduce((diff, byte, index) => diff | (byte ^ b[index]), 0) === 0;
}

async function sign(text: string, password: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(password),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(text));
	return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join(
		''
	);
}

/** Signed with the password, so a new password logs every device out. */
export async function createSession(password: string): Promise<string> {
	const until = String(Date.now() + SESSION_AGE * 1000);
	return `${until}.${await sign(until, password)}`;
}

export async function isSession(session: string | undefined, password: string): Promise<boolean> {
	const [until, signature] = session?.split('.') ?? [];
	if (!password || !until || !signature || !(Number(until) > Date.now())) return false;
	return isSame(signature, await sign(until, password));
}
