import { expect, it } from 'vitest';
import type { RecipeSummary } from '#lib/recipe.ts';
import { containsPattern, rankByTerms } from './search.ts';

const bytes = (text: string) => new TextEncoder().encode(text).length;

it.each([
	['', '%%'],
	[' Čoko ', '%Čoko%'],
	['c\u030Coko', '%čoko%'],
	['100%_\\', '%100\\%\\_\\\\%']
])('searches for %j as %s', (query, pattern) => {
	expect(containsPattern(query)).toBe(pattern);
});

it.each([
	['a', 48],
	['š', 24],
	['抹', 16],
	['🍰', 12],
	['%', 24]
])('cuts a long query of %s between letters', (letter, fits) => {
	const pattern = containsPattern(letter.repeat(100));
	const escaped = letter === '%' ? '\\%' : letter;
	expect(pattern).toBe(`%${escaped.repeat(fits)}%`);
	expect(bytes(pattern)).toBeLessThanOrEqual(50);
	expect(bytes(containsPattern(`a${letter.repeat(100)}`))).toBeLessThanOrEqual(50);
});

it('puts recipes with the most of the searched ingredients first and names the rest', () => {
	const recipe = (id: string): RecipeSummary => ({
		id,
		slug: id,
		title: id,
		description: null,
		imageUrl: null
	});
	const [soup, pasta, cake] = ['soup', 'pasta', 'cake'].map(recipe);
	expect(
		rankByTerms(['leek', 'chicken', 'cream'], [[soup, pasta], [pasta], [cake, pasta]])
	).toEqual([
		{ ...pasta, match: { found: 3, missing: [] } },
		{ ...soup, match: { found: 1, missing: ['chicken', 'cream'] } },
		{ ...cake, match: { found: 1, missing: ['leek', 'chicken'] } }
	]);
});
