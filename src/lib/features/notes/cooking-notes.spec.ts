import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { CookingNote } from '#lib/note.ts';
import { CookingNotes } from './cooking-notes.svelte.ts';

const store = new Map<string, string>();
const site = new Map<string, CookingNote>();
let answer: 'normal' | 'offline' | 'logged out';
let duringRequest: (() => void) | undefined;

const note = (id: string, text = id): CookingNote => ({
	id,
	recipeId: 'cake',
	rating: null,
	text,
	servings: 8,
	version: 1,
	cookedAt: '2026-12-29T00:00:00.000Z'
});

beforeEach(() => {
	store.clear();
	site.clear();
	answer = 'normal';
	duringRequest = undefined;
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => store.set(key, value),
		removeItem: (key: string) => store.delete(key)
	});
	vi.stubGlobal(
		'fetch',
		vi.fn(async (address: string, { method = 'GET', body }: RequestInit = {}) => {
			if (answer === 'offline') throw new TypeError('Failed to fetch');
			if (address === '/api/session') return new Response(null, { status: 204 });
			if (answer === 'logged out') return new Response(null, { status: 401 });
			const id = address.split('/').at(-1)!;
			if (method === 'GET') return Response.json({ notes: [...site.values()] });
			if (method === 'PUT') site.set(id, JSON.parse(String(body)));
			if (method === 'DELETE') site.delete(id);
			const run = duringRequest;
			duringRequest = undefined;
			run?.();
			return new Response(null, { status: 204 });
		})
	);
});

afterEach(() => void vi.unstubAllGlobals());

async function open(): Promise<CookingNotes> {
	const notes = new CookingNotes();
	await notes.logIn('secret');
	await notes.sync();
	return notes;
}

it('never asks the site on a device that is not logged in', async () => {
	const notes = new CookingNotes();
	notes.load();
	await notes.sync();
	expect(notes.loggedIn).toBe(false);
	expect(fetch).not.toHaveBeenCalled();
});

it('keeps notes written without a connection and sends them later', async () => {
	site.set('old', note('old'));
	const notes = await open();
	answer = 'offline';
	notes.save(note('new'));
	notes.remove('old');
	await notes.sync();
	expect(notes.isUnsent('new')).toBe(true);

	const again = new CookingNotes();
	again.load();
	await again.sync();
	expect(again.of('cake').map(({ id }) => id)).toEqual(['new']);

	answer = 'normal';
	await again.sync();
	expect([...site.keys()]).toEqual(['new']);
	expect(again.isUnsent('new')).toBe(false);
});

it('sends a change made while the note was being sent', async () => {
	const notes = await open();
	duringRequest = () => notes.save(note('a', 'second'));
	notes.save(note('a', 'first'));
	await notes.sync();
	expect(site.get('a')?.text).toBe('second');
	expect(notes.isUnsent('a')).toBe(false);
});

it('keeps notes when the login runs out, and does not log out over an unsent one', async () => {
	const notes = await open();
	answer = 'logged out';
	notes.save(note('a'));
	await notes.sync();
	expect([notes.expired, notes.isUnsent('a')]).toEqual([true, true]);
	expect(await notes.logOut()).toBe(false);

	answer = 'normal';
	await notes.logIn('secret');
	await notes.sync();
	expect([notes.expired, site.has('a')]).toEqual([false, true]);
	expect(await notes.logOut()).toBe(true);
	expect([notes.loggedIn, store.size]).toEqual([false, 0]);
});
