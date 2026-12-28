import { env } from 'cloudflare:workers';
import { error } from '@sveltejs/kit';
import { imageReferences, uploadedImageId } from '#lib/recipe.ts';
import { getImages } from '#lib/server/images.ts';
import { getRecipeBySlug } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const stored = await getRecipeBySlug(params.slug);
	if (!stored) error(404, 'Recipe not found');
	const { recipe } = stored;
	const references = imageReferences(recipe, env.PUBLIC_BASE_URL);
	const images = await getImages(references.map(({ imageId }) => imageId));
	const coverId = uploadedImageId(recipe.imageUrl, env.PUBLIC_BASE_URL);
	return { recipe, images, cover: coverId ? images[coverId] : undefined };
};
