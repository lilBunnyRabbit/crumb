import type { RecipeSummary } from '#lib/recipe.ts';

/** D1 refuses a longer LIKE pattern, counted in bytes. */
const MAX_PATTERN_BYTES = 50;

/** A LIKE pattern for text that contains the query. A long query is cut after the last letter that fits. */
export function containsPattern(query: string): string {
	const encoder = new TextEncoder();
	let pattern = '%';
	let bytes = 2;
	for (const letter of query.normalize('NFC').trim()) {
		const escaped = letter.replace(/[\\%_]/, '\\$&');
		bytes += encoder.encode(escaped).length;
		if (bytes > MAX_PATTERN_BYTES) break;
		pattern += escaped;
	}
	return `${pattern}%`;
}

/** Joins the results of one search per term, recipes that match the most terms first. */
export function rankByTerms(terms: string[], results: RecipeSummary[][]): RecipeSummary[] {
	const ids = results.map((recipes) => new Set(recipes.map(({ id }) => id)));
	const recipes = new Map(results.flat().map((recipe) => [recipe.id, recipe]));
	return [...recipes.values()]
		.map((recipe) => {
			const missing = terms.filter((_, index) => !ids[index].has(recipe.id));
			return { ...recipe, match: { found: terms.length - missing.length, missing } };
		})
		.sort((a, b) => b.match.found - a.match.found);
}
