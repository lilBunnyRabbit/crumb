import { TRANSLATION_LANGUAGES, type Language, type TranslationLanguage } from './language.ts';
import type { Recipe, Section } from './recipe.ts';
import { photoProblem, proseAmounts, stepMarkers } from './steps.ts';
import { fail, list, MAX_LENGTH, object, optionalText } from './validation.ts';

export interface SectionTranslation {
	id: string;
	name: string | null;
	ingredients: { id: string; name: string | null; note: string | null }[];
	steps: (string | null)[];
}

/**
 * The texts of a recipe in another language, with the same items in the same order as the recipe.
 * Null is a text that shows in English: the recipe has none, or it is not translated yet.
 */
export interface Translation {
	title: string | null;
	description: string | null;
	imageAlt: string | null;
	gallery: { imageId: string; alt: string | null }[];
	time: string | null;
	equipment: (string | null)[];
	notes: string | null;
	sections: SectionTranslation[];
}

export type Translations = Partial<Record<TranslationLanguage, Translation>>;

/** The translated texts whose English is still the same. */
function keepCurrent(recipe: Recipe, before?: Recipe, old?: Translation): Translation {
	const keep = (now: string | null, was?: string | null, translated?: string | null) =>
		now === was ? (translated ?? null) : null;
	// These have no IDs, so a moved one is found by its English text.
	const keepList = (now: string[], was: string[] = [], translated: (string | null)[] = []) =>
		now.map((text, index) => translated[was[index] === text ? index : was.indexOf(text)] ?? null);
	const keepSection = ({ id, name, ingredients, steps }: Section): SectionTranslation => {
		const was = before?.sections.find((section) => section.id === id);
		const translated = old?.sections.find((section) => section.id === id);
		return {
			id,
			name: keep(name, was?.name, translated?.name),
			ingredients: ingredients.map(({ id, name, note }) => {
				const wasItem = was?.ingredients.find((item) => item.id === id);
				const item = translated?.ingredients.find((item) => item.id === id);
				return {
					id,
					name: keep(name, wasItem?.name, item?.name),
					note: keep(note, wasItem?.note, item?.note)
				};
			}),
			steps: keepList(steps, was?.steps, translated?.steps)
		};
	};
	return {
		title: keep(recipe.title, before?.title, old?.title),
		description: keep(recipe.description, before?.description, old?.description),
		imageAlt: keep(recipe.imageAlt, before?.imageAlt, old?.imageAlt),
		gallery: recipe.gallery.map(({ imageId, alt }) => ({
			imageId,
			alt: keep(
				alt,
				before?.gallery.find((photo) => photo.imageId === imageId)?.alt,
				old?.gallery.find((photo) => photo.imageId === imageId)?.alt
			)
		})),
		time: keep(recipe.time, before?.time, old?.time),
		equipment: keepList(recipe.equipment, before?.equipment, old?.equipment),
		notes: keep(recipe.notes, before?.notes, old?.notes),
		sections: recipe.sections.map(keepSection)
	};
}

/** One text of `input`: left out it stays as it is, null shows the English. */
function piece(
	input: Record<string, unknown>,
	key: string,
	path: string,
	max: number,
	english: string | null,
	current: string | null
): string | null {
	if (input[key] === undefined) return current;
	const translated = optionalText(input[key], `${path}.${key}`, max);
	if (translated !== null && english === null) {
		fail(`${path}.${key}`, 'null, because the recipe has no such text');
	}
	return translated;
}

/** A list of texts, which have no IDs, so there has to be one for each in the recipe. */
function pieces(
	value: unknown,
	path: string,
	max: number,
	english: string[],
	current: (string | null)[]
): (string | null)[] {
	if (value === undefined) return current;
	const translated = list(value, path, 0, (item, itemPath) => optionalText(item, itemPath, max));
	if (translated.length !== english.length) {
		fail(path, `${english.length} items like the recipe, with null for one that stays in English`);
	}
	return translated;
}

/** Updates the named items. Without IDs, as in a new recipe, the list has to name all of them in order. */
function updateItems<T extends object>(
	value: unknown,
	path: string,
	idKey: keyof T & string,
	keys: string[],
	current: T[],
	update: (input: Record<string, unknown>, path: string, item: T, index: number) => T
): T[] {
	if (value === undefined) return current;
	const inputs = list(value, path, 0, (item, itemPath) => object(item, itemPath, [idKey, ...keys]));
	const next = [...current];
	const used = new Set<number>();
	for (const [position, input] of inputs.entries()) {
		const itemPath = `${path}[${position}]`;
		const id = input[idKey];
		const index = id === undefined ? position : current.findIndex((item) => item[idKey] === id);
		if (id === undefined && inputs.length !== current.length) {
			fail(`${itemPath}.${idKey}`, `an ID, or a list of all ${current.length} in recipe order`);
		}
		if (index < 0) fail(`${itemPath}.${idKey}`, 'an ID that is in the recipe at this place');
		if (used.has(index)) fail(`${itemPath}.${idKey}`, 'each item only once');
		used.add(index);
		next[index] = update(input, itemPath, current[index], index);
	}
	return next;
}

/** Amounts written in the text, which the page shows as they are, so a different one would be wrong. */
function amountProblem(translated: string, english: string): string {
	const expected = proseAmounts(english);
	const got = proseAmounts(translated);
	const missing = [...expected.difference(got)].join(', ');
	const extra = [...got.difference(expected)].join(', ');
	return [missing && `missing ${missing}`, extra && `not in the English ${extra}`]
		.filter(Boolean)
		.join('; ');
}

function checkSteps(translated: (string | null)[], section: Section, path: string): void {
	const { name, steps: english } = section;
	for (const [index, step] of translated.entries()) {
		if (step === null) continue;
		const expected = stepMarkers(english[index]).join(' ');
		const got = stepMarkers(step).join(' ');
		if (got !== expected) {
			fail(
				`${path}[${index}]`,
				`the markers of the English step, ${expected || 'which has none'}, got ${got || 'none'}`
			);
		}
		const amounts = amountProblem(step, english[index]);
		if (amounts) {
			fail(
				`${path}[${index}]`,
				`the amounts in the text of "${name}", step ${index + 1}, with the same numbers and units: ${amounts}`
			);
		}
		const problem = photoProblem(step);
		if (problem && !photoProblem(english[index])) {
			fail(`${path}[${index}]`, `a photo as !alt text{imageId}, got "${problem}"`);
		}
	}
}

function parseTranslation(
	value: unknown,
	path: string,
	recipe: Recipe,
	current: Translation
): Translation {
	const input = object(value, path, Object.keys(current));
	const field = (key: 'title' | 'description' | 'imageAlt' | 'time' | 'notes') =>
		piece(input, key, path, MAX_LENGTH[key], recipe[key], current[key]);
	return {
		title: field('title'),
		description: field('description'),
		imageAlt: field('imageAlt'),
		gallery: updateItems(
			input.gallery,
			`${path}.gallery`,
			'imageId',
			['alt'],
			current.gallery,
			(photo, photoPath, { imageId, alt }, index) => ({
				imageId,
				alt: piece(photo, 'alt', photoPath, MAX_LENGTH.photoAlt, recipe.gallery[index].alt, alt)
			})
		),
		time: field('time'),
		equipment: pieces(
			input.equipment,
			`${path}.equipment`,
			MAX_LENGTH.equipment,
			recipe.equipment,
			current.equipment
		),
		notes: field('notes'),
		sections: updateItems(
			input.sections,
			`${path}.sections`,
			'id',
			['name', 'ingredients', 'steps'],
			current.sections,
			(section, sectionPath, old, sectionIndex) => {
				const english = recipe.sections[sectionIndex];
				const stepsPath = `${sectionPath}.steps`;
				const steps = pieces(section.steps, stepsPath, MAX_LENGTH.step, english.steps, old.steps);
				if (section.steps !== undefined) checkSteps(steps, english, stepsPath);
				return {
					id: old.id,
					name: piece(section, 'name', sectionPath, MAX_LENGTH.sectionName, english.name, old.name),
					ingredients: updateItems(
						section.ingredients,
						`${sectionPath}.ingredients`,
						'id',
						['name', 'note'],
						old.ingredients,
						(item, itemPath, { id, name, note }, index) => {
							const { ingredientName, ingredientNote } = MAX_LENGTH;
							const ingredient = english.ingredients[index];
							return {
								id,
								name: piece(item, 'name', itemPath, ingredientName, ingredient.name, name),
								note: piece(item, 'note', itemPath, ingredientNote, ingredient.note, note)
							};
						}
					),
					steps
				};
			}
		)
	};
}

type Piece = [path: string, english: string | null, translated: string | null];

/** Every text of the recipe, with its path in the recipe and its translation. */
function texts(recipe: Recipe, { gallery, equipment, sections, ...translation }: Translation) {
	const all: Piece[] = [
		['title', recipe.title, translation.title],
		['description', recipe.description, translation.description],
		['imageAlt', recipe.imageAlt, translation.imageAlt],
		...recipe.gallery.map(({ alt }, i): Piece => [`gallery[${i}].alt`, alt, gallery[i].alt]),
		['time', recipe.time, translation.time],
		...recipe.equipment.map((item, i): Piece => [`equipment[${i}]`, item, equipment[i]]),
		['notes', recipe.notes, translation.notes]
	];
	for (const [s, { name, ingredients, steps }] of recipe.sections.entries()) {
		const path = `sections[${s}]`;
		const translated = sections[s];
		all.push([`${path}.name`, name, translated.name]);
		for (const [i, ingredient] of ingredients.entries()) {
			const item = translated.ingredients[i];
			all.push([`${path}.ingredients[${i}].name`, ingredient.name, item.name]);
			all.push([`${path}.ingredients[${i}].note`, ingredient.note, item.note]);
		}
		for (const [i, step] of steps.entries()) {
			all.push([`${path}.steps[${i}]`, step, translated.steps[i]]);
		}
	}
	return all;
}

/**
 * The translations of `recipe` after an edit: `value` holds what was sent, `before` the recipe it replaces.
 * A text whose English changed is dropped unless it is sent again, and a language without any text is left out.
 */
export function parseTranslations(
	value: unknown,
	recipe: Recipe,
	before?: Recipe
): Translations | undefined {
	const input = object(
		value === undefined ? {} : value,
		'recipe.translations',
		TRANSLATION_LANGUAGES
	);
	const entries = TRANSLATION_LANGUAGES.flatMap((language) => {
		const sent = input[language];
		const old = before?.translations?.[language];
		if (sent === null || (sent === undefined && !old)) return [];
		const kept = keepCurrent(recipe, before, old);
		const next =
			sent === undefined
				? kept
				: parseTranslation(sent, `recipe.translations.${language}`, recipe, kept);
		const empty = texts(recipe, next).every(([, , translated]) => translated === null);
		return empty ? [] : [[language, next] as const];
	});
	return entries.length ? Object.fromEntries(entries) : undefined;
}

/** For each language, the paths of the texts in the recipe that still show in English. */
export function missingTranslations(
	recipe: Recipe
): Partial<Record<TranslationLanguage, string[]>> {
	return Object.fromEntries(
		Object.entries(recipe.translations ?? {}).map(([language, translation]) => [
			language,
			texts(recipe, translation)
				.filter(([, english, translated]) => english !== null && translated === null)
				.map(([path]) => path)
		])
	);
}

/** The recipe as it reads in a language, with English for everything that is not translated. */
export function translateRecipe(recipe: Recipe, language: Language): Recipe {
	const translation = language === 'en' ? undefined : recipe.translations?.[language];
	if (!translation) return recipe;
	const { gallery, equipment, sections } = translation;
	return {
		...recipe,
		title: translation.title ?? recipe.title,
		description: translation.description ?? recipe.description,
		imageAlt: translation.imageAlt ?? recipe.imageAlt,
		gallery: recipe.gallery.map((photo, i) => ({ ...photo, alt: gallery[i].alt ?? photo.alt })),
		time: translation.time ?? recipe.time,
		equipment: recipe.equipment.map((item, i) => equipment[i] ?? item),
		notes: translation.notes ?? recipe.notes,
		sections: recipe.sections.map((section, s) => ({
			...section,
			name: sections[s].name ?? section.name,
			ingredients: section.ingredients.map((ingredient, i) => ({
				...ingredient,
				name: sections[s].ingredients[i].name ?? ingredient.name,
				note: sections[s].ingredients[i].note ?? ingredient.note
			})),
			steps: section.steps.map((step, i) => sections[s].steps[i] ?? step)
		}))
	};
}
