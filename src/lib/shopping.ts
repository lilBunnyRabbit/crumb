import { addAmounts, adjust, formatQuantity, UnitSystem, type Amount } from './amounts.ts';
import type { Ingredient, Recipe } from './recipe.ts';

export interface ShoppingItem {
	id: string;
	name: string;
	/** More than one when the units cannot be added up, such as 20 g and 1 tbsp. */
	amounts: Amount[];
	/** Some of it is used without an amount, such as salt to taste. */
	more: boolean;
	note: string | null;
}

/** Comes from the tap or the pasta pot. Rose water and coconut water do not. */
const TAP_WATER =
	/^((ice|iced|cold|warm|lukewarm|hot|boiling|pasta|cooking|reserved)[\s-]+)*water$/i;

export function writtenAmount({ quantity, unit, fixed }: Ingredient): Amount {
	return {
		values: quantity === null ? [] : [quantity],
		text: quantity === null ? '' : formatQuantity(quantity, unit ?? ''),
		unit: unit ?? '',
		fixed
	};
}

/**
 * Each note once, without those that a longer one already says. None when a use has no note: the others, such as
 * "only if the nuts are unsalted", would then seem to be about all of it.
 */
function joinNotes(notes: (string | null)[]): string | null {
	if (notes.includes(null)) return null;
	const all = [...new Set(notes.flatMap((note) => note?.replace(/\.$/, '') ?? []))];
	const said = (note: string) =>
		all.some((other) => other !== note && other.toLowerCase().includes(note.toLowerCase()));
	return all.filter((note) => !said(note)).join('; ') || null;
}

/** Everything a recipe needs, the same ingredient of several sections added up. `english` tells which are the same. */
export function shoppingList(recipe: Recipe, english: Recipe, factor: number): ShoppingItem[] {
	const names = new Map(
		english.sections.flatMap(({ ingredients }) => ingredients.map(({ id, name }) => [id, name]))
	);
	const groups = new Map<string, Ingredient[]>();
	for (const ingredient of recipe.sections.flatMap(({ ingredients }) => ingredients)) {
		const name = (names.get(ingredient.id) ?? ingredient.name).trim();
		if (TAP_WATER.test(name)) continue;
		const key = name.toLowerCase();
		groups.set(key, [...(groups.get(key) ?? []), ingredient]);
	}
	return [...groups].map(([key, uses]) => {
		const measured = uses.filter(({ quantity }) => quantity !== null);
		return {
			id: `shopping:${key}`,
			name: uses[0].name,
			amounts: addAmounts(
				measured.map((use) => adjust(writtenAmount(use), factor, UnitSystem.WRITTEN))
			),
			more: measured.length > 0 && measured.length < uses.length,
			note: joinNotes(uses.map(({ note }) => note))
		};
	});
}
