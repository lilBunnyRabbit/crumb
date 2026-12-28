import { json } from '@sveltejs/kit';
import { parseRecipe } from '#lib/recipe.ts';
import { apiError, handleWrite, recipeResource, recipeUrl } from '#lib/server/api.ts';
import { createRecipe, listRecipes } from '#lib/server/recipes.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const recipes = await listRecipes(url.searchParams.get('q') ?? '');
	return json(
		{
			recipes: recipes.map(({ id, slug, title }) => ({
				id,
				title,
				url: recipeUrl(slug, url.origin)
			}))
		},
		{ headers: { 'cache-control': 'no-store' } }
	);
};

export const POST: RequestHandler = ({ request, url }) =>
	handleWrite(request, async (body) => {
		const key = request.headers.get('idempotency-key');
		if (!key || key.length > 200) {
			return apiError(400, 'idempotency_key_required', 'Send an Idempotency-Key header (max 200).');
		}
		const { stored, created } = await createRecipe(parseRecipe(body), body, key);
		return json(recipeResource(stored, url.origin), {
			status: created ? 201 : 200,
			headers: { location: `/api/v1/recipes/${stored.id}` }
		});
	});
