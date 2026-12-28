import { parseNote, type CookingNote } from '#lib/note.ts';
import { apiError } from '#lib/server/api.ts';
import { deleteNote, saveNote } from '#lib/server/notes.ts';
import { requireOwner } from '#lib/server/owner.ts';
import { RecipeValidationError } from '#lib/validation.ts';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request, cookies }) => {
	const denied = await requireOwner(cookies);
	if (denied) return denied;
	let note: CookingNote;
	try {
		note = parseNote(params.id, await request.json().catch(() => null));
	} catch (error) {
		if (error instanceof RecipeValidationError) return apiError(422, 'invalid_note', error.message);
		throw error;
	}
	if (!(await saveNote(note))) return apiError(404, 'not_found', 'No recipe has this ID.');
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async ({ params, cookies }) => {
	const denied = await requireOwner(cookies);
	if (denied) return denied;
	await deleteNote(params.id);
	return new Response(null, { status: 204 });
};
