import { listRecipes } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, parent }) => {
	const { lang } = await parent();
	const query = url.searchParams.get('q') ?? '';
	return { query, recipes: await listRecipes(query, lang) };
};
