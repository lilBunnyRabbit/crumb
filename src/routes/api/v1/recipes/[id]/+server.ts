import { RecipeValidationError } from '#lib/validation.ts';
import { handleWrite, readRevision, recipeResponse } from '#lib/server/api.ts';
import { getRecipe, updateRecipe } from '#lib/server/recipes.ts';
import { parseNewVersion } from '#lib/version.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => recipeResponse(await getRecipe(params.id));

export const PATCH: RequestHandler = ({ params, request }) =>
	handleWrite(request, async (body) => {
		if (typeof body !== 'object' || body === null || !('revision' in body)) {
			throw new RecipeValidationError('revision: expected the revision you fetched');
		}
		const { revision, newVersion, ...patch } = body as Record<string, unknown>;
		return recipeResponse(
			await updateRecipe(params.id, readRevision(revision), patch, parseNewVersion(newVersion))
		);
	});
