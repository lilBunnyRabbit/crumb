import { json } from '@sveltejs/kit';
import { apiError, recipeResource, versionUrl } from '#lib/server/api.ts';
import { getOlderVersion, getRecipe } from '#lib/server/recipes.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const version = Number(params.version);
	const newest = await getRecipe(params.id);
	const stored =
		newest?.version === version ? newest : newest && (await getOlderVersion(newest.id, version));
	if (!stored) return apiError(404, 'not_found', 'No recipe has this ID and version.');
	return json(
		{ ...(await recipeResource(stored)), url: versionUrl(stored.slug, version) },
		{ headers: { 'cache-control': 'no-store' } }
	);
};
