import { handleWrite, readRevision, recipeResponse } from '#lib/server/api.ts';
import { restoreVersion } from '#lib/server/recipes.ts';
import { object } from '#lib/validation.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ params, request }) =>
	handleWrite(request, async (body) => {
		const { revision } = object(body, 'body', ['revision']);
		return recipeResponse(
			await restoreVersion(params.id, readRevision(revision), Number(params.version))
		);
	});
