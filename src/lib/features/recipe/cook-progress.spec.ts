import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CookProgress } from './cook-progress.svelte.ts';

const HOUR = 60 * 60_000;
const store = new Map<string, string>();

beforeEach(() => {
	vi.useFakeTimers();
	store.clear();
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => store.set(key, value)
	});
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

function open(slug = 'cake', stepCount = 10): CookProgress {
	const progress = new CookProgress(slug, 8);
	progress.load(stepCount);
	return progress;
}

it('remembers each recipe on its own', () => {
	const cake = open();
	cake.servings = 1;
	cake.system = 'imperial';
	cake.step = 4;
	cake.toggleTick('honey');
	open('bread').servings = 3;

	const again = open();
	expect([again.servings, again.system, again.step]).toEqual([1, 'imperial', 4]);
	expect([again.isTicked('honey'), again.isTicked('butter')]).toEqual([true, false]);
	expect(open('bread').servings).toBe(3);
});

it('forgets a recipe 12 hours after the last change', () => {
	open().servings = 1;
	vi.advanceTimersByTime(11 * HOUR);
	open().step = 2;
	vi.advanceTimersByTime(11 * HOUR);
	expect(open().servings).toBe(1);
	vi.advanceTimersByTime(HOUR);
	expect(open().started).toBe(false);
});

it('starts over without touching other recipes', () => {
	const cake = open();
	cake.servings = 1;
	cake.toggleTick('honey');
	open('bread').step = 1;
	cake.startOver();
	expect([cake.started, cake.servings, open().started, open('bread').step]).toEqual([
		false,
		8,
		false,
		1
	]);
});

it('stays inside a recipe that lost steps, and survives damaged storage', () => {
	open().step = 9;
	expect(open('cake', 3).step).toBe(2);
	store.set('crumb:progress', '{oops');
	expect(open().started).toBe(false);
});
