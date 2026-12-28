import { json } from '@sveltejs/kit';
import { listSavedRecipes } from '#lib/server/recipes.ts';
import type { RequestHandler } from './$types';

/** For the service worker, which saves again the recipes whose revision changed. */
export const GET: RequestHandler = async () =>
	json(await listSavedRecipes(), { headers: { 'cache-control': 'no-store' } });
