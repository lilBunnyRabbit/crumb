import { photoProblem, stepPhotos } from './steps.ts';
import { parseTranslations, type Translations } from './translations.ts';
import {
	fail,
	list,
	MAX_LENGTH,
	object,
	optionalText,
	RecipeValidationError,
	text
} from './validation.ts';

export interface Ingredient {
	id: string;
	name: string;
	quantity: number | null;
	unit: string | null;
	note: string | null;
	/** The same amount for any number of servings. */
	fixed: boolean;
}

export interface Section {
	id: string;
	name: string;
	ingredients: Ingredient[];
	steps: string[];
}

export const PHOTO_ROLES = ['gallery', 'instruction'] as const;
export type PhotoRole = (typeof PHOTO_ROLES)[number];

export interface GalleryPhoto {
	imageId: string;
	role: PhotoRole;
	alt: string;
	/** Shown with this section; null shows it at the end of the recipe. */
	sectionId: string | null;
}

/** What a page needs to show an uploaded image. */
export interface RecipeImage {
	url: string;
	thumbnailUrl: string;
	width: number;
	height: number;
}

/** Uploaded images by ID. */
export type RecipeImages = Record<string, RecipeImage>;

export interface Recipe {
	title: string;
	description: string | null;
	imageUrl: string | null;
	imageAlt: string | null;
	gallery: GalleryPhoto[];
	servings: number;
	time: string | null;
	tags: string[];
	equipment: string[];
	notes: string | null;
	sections: Section[];
	/** Left out when the recipe is only in English. */
	translations?: Translations;
}

/** How many of the searched ingredients a recipe has. */
export interface TermMatch {
	found: number;
	missing: string[];
}

export interface RecipeSummary {
	/** Set when the search was for more than one ingredient. */
	match?: TermMatch;
	id: string;
	slug: string;
	title: string;
	description: string | null;
	imageUrl: string | null;
}

/** What the service worker needs to keep a recipe for reading offline. */
export interface SavedRecipe {
	slug: string;
	revision: number;
	/** The cover, when it is a link to another site and not an uploaded image. */
	outsideCover: string | null;
}

const RECIPE_FIELDS = [
	'title',
	'description',
	'imageUrl',
	'imageAlt',
	'gallery',
	'servings',
	'time',
	'tags',
	'equipment',
	'notes',
	'sections',
	'translations'
];

/** The ID in a link to one of our own uploaded images, or null for any other link. */
export function uploadedImageId(url: string | null, baseUrl: string): string | null {
	if (!url || !URL.canParse(url)) return null;
	const { origin, pathname } = new URL(url);
	if (origin !== new URL(baseUrl).origin) return null;
	return pathname.match(/^\/images\/([^/]+?)(?:\.webp|\/thumb\.webp)$/)?.[1] ?? null;
}

function imageUrl(value: unknown, path: string, baseUrl: string): string | null {
	const url = optionalText(value, path, 2000);
	if (url === null || uploadedImageId(url, baseUrl)) return url;
	if (!URL.canParse(url) || new URL(url).protocol !== 'https:') {
		fail(path, 'an https:// image link or null');
	}
	return url;
}

function galleryPhoto(value: unknown, path: string): GalleryPhoto {
	// Reads return the last four, so they are accepted back, but never used.
	const input = object(value, path, [
		'imageId',
		'role',
		'alt',
		'sectionId',
		'url',
		'thumbnailUrl',
		'width',
		'height'
	]);
	const role = PHOTO_ROLES.find((known) => known === input.role);
	if (!role) fail(`${path}.role`, PHOTO_ROLES.map((known) => `"${known}"`).join(' or '));
	return {
		imageId: text(input.imageId, `${path}.imageId`, 100),
		role,
		alt: text(input.alt, `${path}.alt`, MAX_LENGTH.photoAlt),
		sectionId: optionalText(input.sectionId, `${path}.sectionId`, 100)
	};
}

function checkGallery(gallery: GalleryPhoto[], sections: Section[], coverId: string | null): void {
	const used = new Set<string>();
	for (const [index, { imageId, sectionId }] of gallery.entries()) {
		const path = `recipe.gallery[${index}]`;
		if (imageId === coverId) {
			fail(`${path}.imageId`, 'an image other than the cover; leave the cover out of the gallery');
		}
		if (used.has(imageId)) fail(`${path}.imageId`, 'each image only once');
		used.add(imageId);
		if (sectionId !== null && !sections.some(({ id }) => id === sectionId)) {
			fail(`${path}.sectionId`, 'the ID of a section that stays in the recipe, or null');
		}
	}
}

/** Steps already saved are skipped, so old text that looks like a photo never blocks another edit. */
function checkStepPhotos(sections: Section[], current?: Recipe): void {
	const saved = new Set(current?.sections.flatMap(({ steps }) => steps));
	for (const [section, { steps }] of sections.entries()) {
		for (const [index, step] of steps.entries()) {
			const problem = saved.has(step) ? null : photoProblem(step);
			if (problem) {
				fail(
					`recipe.sections[${section}].steps[${index}]`,
					`a photo as !alt text{imageId}, got "${problem}"`
				);
			}
		}
	}
}

/** Hands out new IDs, and accepts a given ID once and only if the edited recipe already has it. */
class IdPool {
	private readonly available: Set<string>;

	constructor(recipe?: Recipe) {
		const sections = recipe?.sections ?? [];
		this.available = new Set(
			sections.flatMap((section) => [section.id, ...section.ingredients.map(({ id }) => id)])
		);
	}

	take(value: unknown, path: string): string {
		if (value === undefined) return crypto.randomUUID();
		if (typeof value !== 'string' || !this.available.delete(value)) {
			fail(path, 'an unused ID from the current recipe, or no ID for a new item');
		}
		return value;
	}
}

function ingredient(value: unknown, path: string, ids: IdPool): Ingredient {
	const input = object(value, path, ['id', 'name', 'quantity', 'unit', 'note', 'fixed']);
	const { quantity = null, fixed = false } = input;
	if (quantity !== null && (typeof quantity !== 'number' || !(quantity > 0))) {
		fail(`${path}.quantity`, 'a positive number or null');
	}
	if (typeof fixed !== 'boolean') fail(`${path}.fixed`, 'true or false');
	return {
		id: ids.take(input.id, `${path}.id`),
		name: text(input.name, `${path}.name`, MAX_LENGTH.ingredientName),
		quantity,
		unit: optionalText(input.unit, `${path}.unit`, 40),
		note: optionalText(input.note, `${path}.note`, MAX_LENGTH.ingredientNote),
		fixed
	};
}

function section(value: unknown, path: string, ids: IdPool): Section {
	const input = object(value, path, ['id', 'name', 'ingredients', 'steps']);
	return {
		id: ids.take(input.id, `${path}.id`),
		name: text(input.name, `${path}.name`, MAX_LENGTH.sectionName),
		ingredients: list(input.ingredients, `${path}.ingredients`, 0, (item, itemPath) =>
			ingredient(item, itemPath, ids)
		),
		steps: list(input.steps, `${path}.steps`, 0, (step, stepPath) =>
			text(step, stepPath, MAX_LENGTH.step)
		)
	};
}

/** `baseUrl` is the site's own origin, which tells uploaded covers from outside links. */
export function parseRecipe(value: unknown, baseUrl: string, current?: Recipe): Recipe {
	const input = object(value, 'recipe', RECIPE_FIELDS);
	const ids = new IdPool(current);
	const { servings } = input;
	if (typeof servings !== 'number' || !Number.isInteger(servings) || servings < 1) {
		fail('recipe.servings', 'a positive whole number');
	}
	const cover = imageUrl(input.imageUrl, 'recipe.imageUrl', baseUrl);
	const imageAlt = optionalText(input.imageAlt, 'recipe.imageAlt', MAX_LENGTH.imageAlt);
	const gallery = list(input.gallery ?? [], 'recipe.gallery', 0, galleryPhoto);
	const sections = list(input.sections, 'recipe.sections', 1, (item, path) =>
		section(item, path, ids)
	);
	checkStepPhotos(sections, current);
	checkGallery(gallery, sections, uploadedImageId(cover, baseUrl));
	const recipe: Recipe = {
		title: text(input.title, 'recipe.title', MAX_LENGTH.title),
		description: optionalText(input.description, 'recipe.description', MAX_LENGTH.description),
		imageUrl: cover,
		imageAlt: cover && imageAlt,
		gallery,
		servings,
		time: optionalText(input.time, 'recipe.time', MAX_LENGTH.time),
		tags: list(input.tags ?? [], 'recipe.tags', 0, (tag, path) => text(tag, path, 40)),
		equipment: list(input.equipment ?? [], 'recipe.equipment', 0, (item, path) =>
			text(item, path, MAX_LENGTH.equipment)
		),
		notes: optionalText(input.notes, 'recipe.notes', MAX_LENGTH.notes),
		sections
	};
	return { ...recipe, translations: parseTranslations(input.translations, recipe, current) };
}

/** Fields left out stay as they are; `sectionUpdates` changes the named sections and leaves the rest. */
export function applyRecipePatch(current: Recipe, value: unknown, baseUrl: string): Recipe {
	const { sectionUpdates, ...patch } = object(value, 'recipe', [
		...RECIPE_FIELDS,
		'sectionUpdates'
	]);
	const coverChanges = patch.imageUrl !== undefined && patch.imageUrl !== current.imageUrl;
	// Only translations that are sent get checked; parseRecipe carries over the ones that still fit.
	const base = {
		...current,
		imageAlt: coverChanges ? null : current.imageAlt,
		translations: undefined
	};
	if (sectionUpdates === undefined) return parseRecipe({ ...base, ...patch }, baseUrl, current);
	if (patch.sections !== undefined) {
		throw new RecipeValidationError('recipe: send either sections or sectionUpdates, not both');
	}

	const updates = new Map(
		list(sectionUpdates, 'recipe.sectionUpdates', 1, (item, path) => {
			const update = object(item, path, ['id', 'name', 'ingredients', 'steps']);
			if (!current.sections.some(({ id }) => id === update.id)) {
				fail(`${path}.id`, 'the ID of a section in the current recipe');
			}
			return [update.id, update] as const;
		})
	);
	const sections = current.sections.map((section) => ({ ...section, ...updates.get(section.id) }));
	return parseRecipe({ ...base, ...patch, sections }, baseUrl, current);
}

/** Every uploaded image a recipe shows, with where it is named for error messages. */
export function imageReferences(
	recipe: Recipe,
	baseUrl: string
): { path: string; imageId: string }[] {
	const coverId = uploadedImageId(recipe.imageUrl, baseUrl);
	return [
		...(coverId ? [{ path: 'recipe.imageUrl', imageId: coverId }] : []),
		...recipe.gallery.map(({ imageId }, index) => ({
			path: `recipe.gallery[${index}].imageId`,
			imageId
		})),
		...recipe.sections.flatMap(({ steps }, section) =>
			steps.flatMap((step, index) =>
				stepPhotos(step).map(({ imageId }) => ({
					path: `recipe.sections[${section}].steps[${index}]`,
					imageId
				}))
			)
		)
	];
}

/** Recipes saved before a field existed do not have it in their JSON. */
export function readStoredRecipe(json: string): Recipe {
	const recipe: Partial<Recipe> & Pick<Recipe, 'title' | 'servings' | 'sections'> =
		JSON.parse(json);
	return {
		description: null,
		imageUrl: null,
		imageAlt: null,
		gallery: [],
		time: null,
		tags: [],
		equipment: [],
		notes: null,
		...recipe,
		sections: recipe.sections.map((section) => ({
			...section,
			ingredients: section.ingredients.map((ingredient) => ({
				...ingredient,
				note: ingredient.note ?? null,
				fixed: ingredient.fixed ?? false
			}))
		}))
	};
}

export function slugify(title: string): string {
	const slug = title
		.normalize('NFKD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.slice(0, 80)
		.replace(/^-|-$/g, '');
	return slug || 'recipe';
}
