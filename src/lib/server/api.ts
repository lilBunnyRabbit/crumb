import { env } from 'cloudflare:workers';
import { json } from '@sveltejs/kit';
import { missingTranslations } from '#lib/translations.ts';
import { RecipeValidationError } from '#lib/validation.ts';
import { getImages } from './images.ts';
import { IdempotencyConflictError, RevisionConflictError, type StoredRecipe } from './recipes.ts';

export function apiError(status: number, code: string, message: string): Response {
	return json({ error: { code, message } }, { status, headers: { 'cache-control': 'no-store' } });
}

export function recipeUrl(slug: string): string {
	return `${env.PUBLIC_BASE_URL}/recipes/${slug}`;
}

export async function recipeResource({ slug, recipe, ...stored }: StoredRecipe) {
	const images = await getImages(recipe.gallery.map(({ imageId }) => imageId));
	const gallery = recipe.gallery.map((photo) => ({ ...photo, ...images[photo.imageId] }));
	return {
		...stored,
		recipe: { ...recipe, gallery },
		missingTranslations: recipe.translations && missingTranslations(recipe),
		url: recipeUrl(slug)
	};
}

async function digest(value: string): Promise<Uint8Array> {
	return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

async function canWrite(request: Request): Promise<boolean> {
	const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
	if (!token || !env.RECIPE_WRITE_TOKEN) return false;
	const [given, expected] = await Promise.all([digest(token), digest(env.RECIPE_WRITE_TOKEN)]);
	return given.reduce((diff, byte, index) => diff | (byte ^ expected[index]), 0) === 0;
}

export async function requireWriteToken(request: Request): Promise<Response | null> {
	if (await canWrite(request)) return null;
	return apiError(401, 'unauthorized', 'A valid recipe write token is required.');
}

/** Checks the write token, reads the JSON body and turns recipe errors into API responses. */
export async function handleWrite(
	request: Request,
	write: (body: unknown) => Promise<Response>
): Promise<Response> {
	const denied = await requireWriteToken(request);
	if (denied) return denied;

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return apiError(400, 'invalid_json', 'The request body is not valid JSON.');
	}

	try {
		return await write(body);
	} catch (error) {
		if (error instanceof RecipeValidationError) {
			return apiError(422, 'invalid_recipe', error.message);
		}
		if (error instanceof IdempotencyConflictError) {
			return apiError(
				409,
				'idempotency_conflict',
				'This Idempotency-Key was already used with a different recipe.'
			);
		}
		if (error instanceof RevisionConflictError) {
			return apiError(
				409,
				'revision_conflict',
				'The recipe changed since this revision. Get it again and reapply the edit.'
			);
		}
		throw error;
	}
}
