import { afterEach, expect, it, vi } from 'vitest';
import { createSession, isSame, isSession, SESSION_AGE } from './session.ts';

afterEach(() => void vi.useRealTimers());

it('accepts a session until it ends or the password changes', async () => {
	vi.useFakeTimers();
	const session = await createSession('secret');
	expect(await isSession(session, 'secret')).toBe(true);
	expect(await isSession(session, 'other')).toBe(false);
	vi.advanceTimersByTime(SESSION_AGE * 1000);
	expect(await isSession(session, 'secret')).toBe(false);
});

it('refuses sessions that were made up or changed', async () => {
	const [until, signature] = (await createSession('secret')).split('.');
	const later = `${Number(until) + 1}.${signature}`;
	for (const session of [undefined, '', '.', until, `${until}.`, later, `NaN.${signature}`]) {
		expect(await isSession(session, 'secret')).toBe(false);
	}
	expect(await isSession(await createSession('x'), '')).toBe(false);
});

it('compares texts', async () => {
	expect(await isSame('a', 'a')).toBe(true);
	expect(await isSame('a', 'ab')).toBe(false);
});
