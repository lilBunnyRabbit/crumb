import { listRecipes } from '#lib/server/recipes.ts';
import { searchTerms } from '#lib/search-terms.ts';
import { rankByTerms } from '#lib/server/search.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	const { lang } = await parent();
	const query = url.searchParams.get('q') ?? '';
	const terms = searchTerms(query);
	if (terms.length < 2) return { query, recipes: await listRecipes(terms[0], lang) };
	const results = await Promise.all(terms.map((term) => listRecipes(term, lang)));
	return { query, recipes: rankByTerms(terms, results) };
};
