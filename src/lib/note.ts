import { fail, object, optionalText } from './validation.ts';

export const MAX_RATING = 5;
export const MAX_NOTE_LENGTH = 2000;

/** What the owner wrote after cooking a recipe. */
export interface CookingNote {
	id: string;
	recipeId: string;
	/** 1 to 5 stars. */
	rating: number | null;
	text: string | null;
	servings: number;
	/** Of the recipe. Null when the note does not tell, and then the site takes the newest. */
	version: number | null;
	cookedAt: string;
}

function whole(value: unknown, path: string, max: number): number {
	if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > max) {
		fail(path, `a whole number from 1 to ${max}`);
	}
	return value as number;
}

export function parseNote(id: string, value: unknown): CookingNote {
	const input = object(value, 'note', [
		'id',
		'recipeId',
		'rating',
		'text',
		'servings',
		'version',
		'cookedAt'
	]);
	const { recipeId, cookedAt } = input;
	if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(id)) fail('id', 'a UUID');
	if (typeof recipeId !== 'string') fail('recipeId', 'the ID of a recipe');
	if (typeof cookedAt !== 'string' || Number.isNaN(Date.parse(cookedAt))) {
		fail('cookedAt', 'a date and time');
	}
	const rating = input.rating == null ? null : whole(input.rating, 'rating', MAX_RATING);
	const text = optionalText(input.text, 'text', MAX_NOTE_LENGTH);
	if (!rating && !text) fail('note', 'a rating or a text');
	return {
		id,
		recipeId,
		rating,
		text,
		servings: whole(input.servings, 'servings', 1000),
		version: input.version == null ? null : whole(input.version, 'version', 100_000),
		cookedAt: new Date(cookedAt).toISOString()
	};
}
