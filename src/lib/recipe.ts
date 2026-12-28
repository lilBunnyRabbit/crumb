import { photoProblem, stepPhotos } from './steps.ts';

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
}

export interface RecipeSummary {
	id: string;
	slug: string;
	title: string;
	description: string | null;
	imageUrl: string | null;
}

export class RecipeValidationError extends Error {}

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
	'sections'
];

function fail(path: string, expected: string): never {
	throw new RecipeValidationError(`${path}: expected ${expected}`);
}

function object(value: unknown, path: string, keys: string[]): Record<string, unknown> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(path, 'an object');
	const unknown = Object.keys(value).find((key) => !keys.includes(key));
	if (unknown) throw new RecipeValidationError(`${path}: unknown field "${unknown}"`);
	return value as Record<string, unknown>;
}

function text(value: unknown, path: string, max: number): string {
	if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
		fail(path, `non-empty text up to ${max} characters`);
	}
	return value.trim();
}

function optionalText(value: unknown, path: string, max: number): string | null {
	return value === undefined || value === null ? null : text(value, path, max);
}

function list<T>(
	value: unknown,
	path: string,
	min: number,
	parse: (item: unknown, path: string) => T
): T[] {
	if (!Array.isArray(value) || value.length < min || value.length > 100) {
		fail(path, `a list of ${min} to 100 items`);
	}
	return value.map((item, index) => parse(item, `${path}[${index}]`));
}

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
		alt: text(input.alt, `${path}.alt`, 500),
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
		name: text(input.name, `${path}.name`, 200),
		quantity,
		unit: optionalText(input.unit, `${path}.unit`, 40),
		note: optionalText(input.note, `${path}.note`, 300),
		fixed
	};
}

function section(value: unknown, path: string, ids: IdPool): Section {
	const input = object(value, path, ['id', 'name', 'ingredients', 'steps']);
	return {
		id: ids.take(input.id, `${path}.id`),
		name: text(input.name, `${path}.name`, 200),
		ingredients: list(input.ingredients, `${path}.ingredients`, 0, (item, itemPath) =>
			ingredient(item, itemPath, ids)
		),
		steps: list(input.steps, `${path}.steps`, 0, (step, stepPath) => text(step, stepPath, 2000))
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
	const imageAlt = optionalText(input.imageAlt, 'recipe.imageAlt', 500);
	const gallery = list(input.gallery ?? [], 'recipe.gallery', 0, galleryPhoto);
	const sections = list(input.sections, 'recipe.sections', 1, (item, path) =>
		section(item, path, ids)
	);
	checkStepPhotos(sections, current);
	checkGallery(gallery, sections, uploadedImageId(cover, baseUrl));
	return {
		title: text(input.title, 'recipe.title', 200),
		description: optionalText(input.description, 'recipe.description', 1000),
		imageUrl: cover,
		imageAlt: cover && imageAlt,
		gallery,
		servings,
		time: optionalText(input.time, 'recipe.time', 60),
		tags: list(input.tags ?? [], 'recipe.tags', 0, (tag, path) => text(tag, path, 40)),
		equipment: list(input.equipment ?? [], 'recipe.equipment', 0, (item, path) =>
			text(item, path, 200)
		),
		notes: optionalText(input.notes, 'recipe.notes', 5000),
		sections
	};
}

/** Fields left out stay as they are; `sectionUpdates` changes the named sections and leaves the rest. */
export function applyRecipePatch(current: Recipe, value: unknown, baseUrl: string): Recipe {
	const { sectionUpdates, ...patch } = object(value, 'recipe', [
		...RECIPE_FIELDS,
		'sectionUpdates'
	]);
	const coverChanges = patch.imageUrl !== undefined && patch.imageUrl !== current.imageUrl;
	const base = coverChanges ? { ...current, imageAlt: null } : current;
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
