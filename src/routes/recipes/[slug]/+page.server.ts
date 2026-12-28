import { env } from 'cloudflare:workers';
import { error } from '@sveltejs/kit';
import type { Language } from '#lib/language.ts';
import { messages } from '#lib/messages.ts';
import { imageReferences, uploadedImageId } from '#lib/recipe.ts';
import { getImages } from '#lib/server/images.ts';
import { getRecipeBySlug } from '#lib/server/recipes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, parent, locals }) => {
	const { lang: chosen } = await parent();
	const stored = await getRecipeBySlug(params.slug);
	if (!stored) error(404, messages[chosen].recipeNotFound);
	const { recipe } = stored;
	const references = imageReferences(recipe, env.PUBLIC_BASE_URL);
	const images = await getImages(references.map(({ imageId }) => imageId));
	const coverId = uploadedImageId(recipe.imageUrl, env.PUBLIC_BASE_URL);
	const lang: Language = chosen !== 'en' && recipe.translations?.[chosen] ? chosen : 'en';
	locals.lang = lang;
	return { lang, id: stored.id, recipe, images, cover: coverId ? images[coverId] : undefined };
};
