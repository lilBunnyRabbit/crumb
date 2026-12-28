import { env } from 'cloudflare:workers';
import {
	applyRecipePatch,
	imageReferences,
	parseRecipe,
	readStoredRecipe,
	slugify,
	uploadedImageId,
	type Recipe,
	type RecipeSummary,
	type SavedRecipe
} from '#lib/recipe.ts';
import type { Language } from '#lib/language.ts';
import { RecipeValidationError } from '#lib/validation.ts';
import { getImages, imageLinks } from './images.ts';
import { containsPattern } from './search.ts';

export interface StoredRecipe {
	id: string;
	slug: string;
	revision: number;
	updatedAt: string;
	recipe: Recipe;
}

interface RecipeRow {
	id: string;
	slug: string;
	recipe_json: string;
	revision: number;
	updated_at: string;
	request_hash: string;
}

export class IdempotencyConflictError extends Error {}
export class RevisionConflictError extends Error {}

function toStoredRecipe(row: RecipeRow): StoredRecipe {
	return {
		id: row.id,
		slug: row.slug,
		revision: row.revision,
		updatedAt: row.updated_at,
		recipe: readStoredRecipe(row.recipe_json)
	};
}

async function findBy(
	column: 'id' | 'slug' | 'idempotency_key',
	value: string
): Promise<RecipeRow | null> {
	return env.DB.prepare(`SELECT * FROM recipes WHERE ${column} = ?`).bind(value).first<RecipeRow>();
}

export async function getRecipe(id: string): Promise<StoredRecipe | null> {
	const row = await findBy('id', id);
	return row && toStoredRecipe(row);
}

export async function getRecipeBySlug(slug: string): Promise<StoredRecipe | null> {
	const row = await findBy('slug', slug);
	return row && toStoredRecipe(row);
}

async function hash(body: unknown): Promise<string> {
	const bytes = new TextEncoder().encode(JSON.stringify(body));
	return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
}

async function requireImages(recipe: Recipe): Promise<void> {
	const references = imageReferences(recipe, env.PUBLIC_BASE_URL);
	const images = await getImages(references.map(({ imageId }) => imageId));
	const missing = references.find(({ imageId }) => !Object.hasOwn(images, imageId));
	if (missing) {
		throw new RecipeValidationError(
			`${missing.path}: no uploaded image has the ID "${missing.imageId}"`
		);
	}
}

export async function createRecipe(
	body: unknown,
	idempotencyKey: string
): Promise<{ stored: StoredRecipe; created: boolean }> {
	const recipe = parseRecipe(body, env.PUBLIC_BASE_URL);
	await requireImages(recipe);
	const id = crypto.randomUUID();
	const requestHash = await hash(body);
	const recipeJson = JSON.stringify(recipe);
	const baseSlug = slugify(recipe.title);

	// ON CONFLICT covers both the slug and the idempotency key, so a skipped insert is either
	// a retry (the key exists) or a taken slug (try again with a unique suffix).
	for (const slug of [baseSlug, `${baseSlug}-${id.slice(0, 8)}`]) {
		const row = await env.DB.prepare(
			`INSERT INTO recipes (id, slug, title, recipe_json, updated_at, idempotency_key, request_hash)
			VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING *`
		)
			.bind(
				id,
				slug,
				recipe.title,
				recipeJson,
				new Date().toISOString(),
				idempotencyKey,
				requestHash
			)
			.first<RecipeRow>();
		if (row) return { stored: toStoredRecipe(row), created: true };

		const existing = await findBy('idempotency_key', idempotencyKey);
		if (existing) {
			if (existing.request_hash !== requestHash) throw new IdempotencyConflictError();
			return { stored: toStoredRecipe(existing), created: false };
		}
	}
	throw new Error('Could not allocate a recipe slug');
}

export async function updateRecipe(
	id: string,
	revision: number,
	patch: unknown
): Promise<StoredRecipe | null> {
	const current = await getRecipe(id);
	if (!current) return null;
	if (current.revision !== revision) throw new RevisionConflictError();

	const recipe = applyRecipePatch(current.recipe, patch, env.PUBLIC_BASE_URL);
	await requireImages(recipe);
	const row = await env.DB.prepare(
		`UPDATE recipes SET title = ?, recipe_json = ?, updated_at = ?, revision = revision + 1
		WHERE id = ? AND revision = ? RETURNING *`
	)
		.bind(recipe.title, JSON.stringify(recipe), new Date().toISOString(), id, revision)
		.first<RecipeRow>();
	if (!row) throw new RevisionConflictError();
	return toStoredRecipe(row);
}

/** The recipes on the home page, with what tells whether a saved copy is still the latest one. */
export async function listSavedRecipes(): Promise<SavedRecipe[]> {
	const { results } = await env.DB.prepare(
		`SELECT slug, revision, json_extract(recipe_json, '$.imageUrl') AS imageUrl
		FROM recipes ORDER BY updated_at DESC LIMIT 100`
	).all<{ slug: string; revision: number; imageUrl: string | null }>();
	return results.map(({ slug, revision, imageUrl }) => ({
		slug,
		revision,
		outsideCover: uploadedImageId(imageUrl, env.PUBLIC_BASE_URL) ? null : imageUrl
	}));
}

/** LIKE ignores case only from A to Z, so both sides get the accented letters of recipe names lowered here. */
function lowered(sql: string): string {
	return [...'ČčŠšŽžĆćĐđÉéÈèÊêÀàÂâÇçÄäÖöÜüÑñ'.matchAll(/../gu)].reduce(
		(inner, [[upper, lower]]) => `replace(${inner}, '${upper}', '${lower}')`,
		sql
	);
}

/** Finds recipes by title or ingredient in any language, or by tag, title matches first, and names them in `language` where it can. */
export async function listRecipes(query = '', language: Language = 'en'): Promise<RecipeSummary[]> {
	const translated = (field: string) =>
		`json_extract(recipe_json, '$.translations.' || ?2 || '.${field}')`;
	const matches = (sql: string) => `${lowered(sql)} LIKE ${lowered('?1')} ESCAPE '\\'`;
	const { results } = await env.DB.prepare(
		`SELECT id, slug, coalesce(${translated('title')}, title) AS title,
			coalesce(${translated('description')}, json_extract(recipe_json, '$.description')) AS description,
			json_extract(recipe_json, '$.imageUrl') AS imageUrl,
			${matches('title')} OR EXISTS (
				SELECT 1 FROM json_each(recipe_json, '$.translations')
				WHERE ${matches("json_extract(value, '$.title')")}
			) AS titleMatches
		FROM recipes
		WHERE titleMatches OR EXISTS (
			SELECT 1 FROM json_each(recipe_json, '$.tags') WHERE ${matches('value')}
		) OR EXISTS (
			SELECT 1 FROM json_tree(recipe_json)
			WHERE key = 'name' AND path LIKE '%.ingredients[%' AND ${matches('value')}
		)
		ORDER BY titleMatches DESC, updated_at DESC LIMIT 100`
	)
		.bind(containsPattern(query), language)
		.all<RecipeSummary & { titleMatches: number }>();
	return results.map(({ titleMatches: _, ...recipe }) => {
		const coverId = uploadedImageId(recipe.imageUrl, env.PUBLIC_BASE_URL);
		return coverId ? { ...recipe, imageUrl: imageLinks(coverId).thumbnailUrl } : recipe;
	});
}
