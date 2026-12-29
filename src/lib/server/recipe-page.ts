import { env } from 'cloudflare:workers';
import type { Language } from '#lib/language.ts';
import { imageReferences, uploadedImageId } from '#lib/recipe.ts';
import { getImages } from './images.ts';
import { listVersions, type StoredRecipe } from './recipes.ts';

/** What the page of a recipe shows, whichever version it is. */
export async function recipePage(stored: StoredRecipe, chosen: Language, locals: App.Locals) {
	const { id, slug, recipe, version } = stored;
	const references = imageReferences(recipe, env.PUBLIC_BASE_URL);
	const [images, versions] = await Promise.all([
		getImages(references.map(({ imageId }) => imageId)),
		listVersions(id)
	]);
	const coverId = uploadedImageId(recipe.imageUrl, env.PUBLIC_BASE_URL);
	const lang: Language = chosen !== 'en' && recipe.translations?.[chosen] ? chosen : 'en';
	locals.lang = lang;
	const cover = coverId ? images[coverId] : undefined;
	return { lang, id, slug, recipe, version, versions, images, cover };
}

export type RecipePageData = Awaited<ReturnType<typeof recipePage>>;
