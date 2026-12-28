import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CookTimers, formatLeft } from './cook-timers.svelte.ts';

const MINUTE = 60_000;
const rest = { id: 'rest', name: 'Dough', detail: '2 minutes', href: '/', duration: 2 * MINUTE };

beforeEach(() => {
	vi.useFakeTimers();
	const store = new Map<string, string>();
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => store.set(key, value)
	});
	vi.stubGlobal(
		'AudioContext',
		class {
			state = 'suspended';
			resume = async () => {};
		}
	);
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

function wait(timers: CookTimers, ms: number) {
	vi.advanceTimersByTime(ms);
	timers.tick();
}

it('does not start the same timer twice, but restarts a finished one', () => {
	const timers = new CookTimers();
	timers.start(rest);
	wait(timers, MINUTE);
	timers.start(rest);
	expect(timers.list).toHaveLength(1);
	expect(timers.left(timers.list[0])).toBe(MINUTE);
	wait(timers, MINUTE);
	expect(timers.isDone(timers.list[0])).toBe(true);
	timers.start(rest);
	expect(timers.list).toHaveLength(1);
	expect(timers.left(timers.list[0])).toBe(2 * MINUTE);
});

it('stands still while paused and goes on from there', () => {
	const timers = new CookTimers();
	timers.start(rest);
	wait(timers, MINUTE);
	timers.togglePause(timers.list[0]);
	wait(timers, 10 * MINUTE);
	expect(timers.left(timers.list[0])).toBe(MINUTE);
	timers.addMinute(timers.list[0]);
	timers.togglePause(timers.list[0]);
	wait(timers, MINUTE);
	expect(timers.left(timers.list[0])).toBe(MINUTE);
});

it('adds a minute to a finished timer', () => {
	const timers = new CookTimers();
	timers.start(rest);
	wait(timers, 5 * MINUTE);
	timers.addMinute(timers.list[0]);
	expect(timers.left(timers.list[0])).toBe(MINUTE);
});

it('keeps counting after the page was closed', () => {
	new CookTimers().start(rest);
	vi.advanceTimersByTime(MINUTE);
	const reopened = new CookTimers();
	reopened.load();
	expect(reopened.left(reopened.list[0])).toBe(MINUTE);
});

it.each([
	[0, '0:00'],
	[59_001, '1:00'],
	[4 * 3_600_000 - 1000, '3:59:59']
])('formats %d ms as %s', (ms, expected) => {
	expect(formatLeft(ms)).toBe(expected);
});
