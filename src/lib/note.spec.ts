import { expect, it } from 'vitest';
import { parseNote } from './note.ts';

const id = '5c4b7a0e-1c53-4a53-9a39-0f3c6a1c2b11';
const note = {
	recipeId: 'cake',
	rating: 4,
	text: ' Less sugar ',
	servings: 8,
	version: 2,
	cookedAt: '2026-12-29'
};

it('reads a note', () => {
	expect(parseNote(id, note)).toEqual({
		...note,
		id,
		text: 'Less sugar',
		cookedAt: '2026-12-29T00:00:00.000Z'
	});
	expect(parseNote(id, { ...note, rating: null }).rating).toBeNull();
	expect(parseNote(id, { ...note, text: null }).text).toBeNull();
	expect(parseNote(id, { ...note, version: undefined }).version).toBeNull();
});

it.each([
	['id', 'x', note],
	['rating', id, { ...note, rating: 6 }],
	['rating', id, { ...note, rating: 2.5 }],
	['text', id, { ...note, text: 'a'.repeat(2001) }],
	['a rating or a text', id, { ...note, rating: null, text: null }],
	['servings', id, { ...note, servings: 0 }],
	['version', id, { ...note, version: 0 }],
	['cookedAt', id, { ...note, cookedAt: 'yesterday' }],
	['unknown field', id, { ...note, stars: 1 }]
])('refuses a wrong %s', (message, noteId, value) => {
	expect(() => parseNote(noteId, value)).toThrow(message);
});
