import { json } from '@sveltejs/kit';
import { apiError, versionUrl } from '#lib/server/api.ts';
import { getRecipe, listVersions } from '#lib/server/recipes.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const recipe = await getRecipe(params.id);
	if (!recipe) return apiError(404, 'not_found', 'No recipe has this ID.');
	const versions = (await listVersions(recipe.id)).map((version) => ({
		...version,
		url: versionUrl(recipe.slug, version.version)
	}));
	return json({ versions }, { headers: { 'cache-control': 'no-store' } });
};
