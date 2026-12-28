import { json } from '@sveltejs/kit';
import { RecipeValidationError } from '#lib/recipe.ts';
import { apiError, handleWrite, recipeResource } from '#lib/server/api.ts';
import { getRecipe, updateRecipe, type StoredRecipe } from '#lib/server/recipes.ts';
import type { RequestHandler } from './$types';

function respond(stored: StoredRecipe | null, origin: string): Response {
	if (!stored) return apiError(404, 'not_found', 'No recipe has this ID.');
	return json(recipeResource(stored, origin), { headers: { 'cache-control': 'no-store' } });
}

export const GET: RequestHandler = async ({ params, url }) =>
	respond(await getRecipe(params.id), url.origin);

export const PATCH: RequestHandler = ({ params, request, url }) =>
	handleWrite(request, async (body) => {
		if (typeof body !== 'object' || body === null || !('revision' in body)) {
			throw new RecipeValidationError('revision: expected the revision you fetched');
		}
		const { revision, ...patch } = body;
		if (typeof revision !== 'number') {
			throw new RecipeValidationError('revision: expected a number');
		}
		return respond(await updateRecipe(params.id, revision, patch), url.origin);
	});
