import { json } from '@sveltejs/kit';
import { listNotes } from '#lib/server/notes.ts';
import { requireNoteReader } from '#lib/server/owner.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, request, cookies }) => {
	const denied = await requireNoteReader(cookies, request);
	if (denied) return denied;
	const notes = await listNotes(url.searchParams.get('recipeId'));
	return json({ notes }, { headers: { 'cache-control': 'no-store' } });
};
