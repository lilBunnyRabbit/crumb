import { error } from '@sveltejs/kit';
import { getRecipeBySlug } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const stored = await getRecipeBySlug(params.slug);
	if (!stored) error(404, 'Recipe not found');
	return { recipe: stored.recipe };
};
