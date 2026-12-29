import { env } from 'cloudflare:workers';
import type { CookingNote } from '#lib/note.ts';

/** Last cooked first, of one recipe or of all. */
export async function listNotes(recipeId: string | null): Promise<CookingNote[]> {
	const { results } = await env.DB.prepare(
		`SELECT id, recipe_id AS recipeId, rating, text, servings, version, cooked_at AS cookedAt
		FROM notes WHERE ?1 IS NULL OR recipe_id = ?1 ORDER BY cooked_at DESC`
	)
		.bind(recipeId)
		.all<CookingNote>();
	return results;
}

/** False when the recipe does not exist. */
export async function saveNote(note: CookingNote): Promise<boolean> {
	const row = await env.DB.prepare(
		`INSERT INTO notes (id, recipe_id, rating, text, servings, cooked_at, version)
		SELECT ?1, id, ?3, ?4, ?5, ?6, coalesce(?7, version) FROM recipes WHERE id = ?2
		ON CONFLICT (id) DO UPDATE SET rating = excluded.rating, text = excluded.text,
			servings = excluded.servings, cooked_at = excluded.cooked_at,
			version = coalesce(?7, notes.version)
		RETURNING id`
	)
		.bind(
			note.id,
			note.recipeId,
			note.rating,
			note.text,
			note.servings,
			note.cookedAt,
			note.version
		)
		.first();
	return row !== null;
}

export async function deleteNote(id: string): Promise<void> {
	await env.DB.prepare('DELETE FROM notes WHERE id = ?').bind(id).run();
}
