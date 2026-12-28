import { json } from '@sveltejs/kit';
import { RecipeValidationError } from '#lib/validation.ts';
import { apiError, handleWrite, recipeResource } from '#lib/server/api.ts';
import { getRecipe, updateRecipe, type StoredRecipe } from '#lib/server/recipes.ts';
import type { RequestHandler } from './$types';

async function respond(stored: StoredRecipe | null): Promise<Response> {
	if (!stored) return apiError(404, 'not_found', 'No recipe has this ID.');
	return json(await recipeResource(stored), { headers: { 'cache-control': 'no-store' } });
}

export const GET: RequestHandler = async ({ params }) => respond(await getRecipe(params.id));

export const PATCH: RequestHandler = ({ params, request }) =>
	handleWrite(request, async (body) => {
		if (typeof body !== 'object' || body === null || !('revision' in body)) {
			throw new RecipeValidationError('revision: expected the revision you fetched');
		}
		const { revision, ...patch } = body;
		if (typeof revision !== 'number') {
			throw new RecipeValidationError('revision: expected a number');
		}
		return respond(await updateRecipe(params.id, revision, patch));
	});
