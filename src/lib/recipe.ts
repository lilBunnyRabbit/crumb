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

export interface Recipe {
	title: string;
	description: string | null;
	imageUrl: string | null;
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
	servings: number;
	time: string | null;
}

export class RecipeValidationError extends Error {}

const RECIPE_FIELDS = [
	'title',
	'description',
	'imageUrl',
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

function imageUrl(value: unknown, path: string): string | null {
	const url = optionalText(value, path, 2000);
	if (url !== null && !(URL.canParse(url) && new URL(url).protocol === 'https:')) {
		fail(path, 'an https:// image link or null');
	}
	return url;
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

export function parseRecipe(value: unknown, current?: Recipe): Recipe {
	const input = object(value, 'recipe', RECIPE_FIELDS);
	const ids = new IdPool(current);
	const { servings } = input;
	if (typeof servings !== 'number' || !Number.isInteger(servings) || servings < 1) {
		fail('recipe.servings', 'a positive whole number');
	}
	return {
		title: text(input.title, 'recipe.title', 200),
		description: optionalText(input.description, 'recipe.description', 1000),
		imageUrl: imageUrl(input.imageUrl, 'recipe.imageUrl'),
		servings,
		time: optionalText(input.time, 'recipe.time', 60),
		tags: list(input.tags ?? [], 'recipe.tags', 0, (tag, path) => text(tag, path, 40)),
		equipment: list(input.equipment ?? [], 'recipe.equipment', 0, (item, path) =>
			text(item, path, 200)
		),
		notes: optionalText(input.notes, 'recipe.notes', 5000),
		sections: list(input.sections, 'recipe.sections', 1, (item, path) => section(item, path, ids))
	};
}

/** Fields left out stay as they are; `sectionUpdates` changes the named sections and leaves the rest. */
export function applyRecipePatch(current: Recipe, value: unknown): Recipe {
	const { sectionUpdates, ...patch } = object(value, 'recipe', [
		...RECIPE_FIELDS,
		'sectionUpdates'
	]);
	if (sectionUpdates === undefined) return parseRecipe({ ...current, ...patch }, current);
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
	return parseRecipe({ ...current, ...patch, sections }, current);
}

/** Recipes saved before a field existed do not have it in their JSON. */
export function readStoredRecipe(json: string): Recipe {
	const recipe: Partial<Recipe> & Pick<Recipe, 'title' | 'servings' | 'sections'> =
		JSON.parse(json);
	return {
		description: null,
		imageUrl: null,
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
