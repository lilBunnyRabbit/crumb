import { error, redirect } from '@sveltejs/kit';
import { messages } from '#lib/messages.ts';
import { recipePage } from '#lib/server/recipe-page.ts';
import { getOlderVersion, getRecipeBySlug } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, parent, locals, url }) => {
	const { lang } = await parent();
	const newest = await getRecipeBySlug(params.slug);
	const version = Number(params.version);
	if (newest?.version === version) redirect(307, `/recipes/${newest.slug}${url.search}`);
	const stored = newest && (await getOlderVersion(newest.id, version));
	if (!stored) error(404, messages[lang].recipeNotFound);
	return recipePage(stored, lang, locals);
};
