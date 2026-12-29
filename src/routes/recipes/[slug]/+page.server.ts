import { error } from '@sveltejs/kit';
import { messages } from '#lib/messages.ts';
import { recipePage } from '#lib/server/recipe-page.ts';
import { getRecipeBySlug } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, parent, locals }) => {
	const { lang } = await parent();
	const stored = await getRecipeBySlug(params.slug);
	if (!stored) error(404, messages[lang].recipeNotFound);
	return recipePage(stored, lang, locals);
};
