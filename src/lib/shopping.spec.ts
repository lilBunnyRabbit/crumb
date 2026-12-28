import { expect, it } from 'vitest';
import { formatAmount } from './amounts.ts';
import type { Ingredient, Recipe } from './recipe.ts';
import { shoppingList } from './shopping.ts';

let id = 0;

function use(name: string, quantity: number | null, unit: string | null, more = {}): Ingredient {
	return { id: String(id++), name, quantity, unit, note: null, fixed: false, ...more };
}

const recipeWith = (...sections: Ingredient[][]) =>
	({ sections: sections.map((ingredients) => ({ ingredients })) }) as Recipe;

function listed(recipe: Recipe, factor = 1): string[] {
	return shoppingList(recipe, recipe, factor).map(({ name, amounts, more }) =>
		[amounts.map(formatAmount).join(' + '), name, more && '(more)'].filter(Boolean).join(' ')
	);
}

it('adds up the same ingredient of several sections', () => {
	const cake = recipeWith(
		[use('Whipping cream', 180, 'g'), use('Eggs', 3, null)],
		[use('whipping cream', 150, 'g'), use('Sugar', 1, 'kg')],
		[use('Whipping cream', 150, 'g'), use('Sugar', 50, 'g')]
	);
	expect(listed(cake)).toEqual(['480 g Whipping cream', '3 Eggs', '1050 g Sugar']);
	expect(listed(cake, 0.5)).toEqual(['240 g Whipping cream', '1½ Eggs', '525 g Sugar']);
});

it('keeps amounts apart that cannot be added, and scales only what is not fixed', () => {
	const recipe = recipeWith(
		[use('Butter', 20, 'g'), use('Oil', 1, 'tbsp'), use('Salt', 1, 'pinch', { fixed: true })],
		[use('Butter', 1, 'tbsp'), use('Oil', 1, 'tsp'), use('Salt', 1, 'pinch')]
	);
	expect(listed(recipe, 2)).toEqual(['40 g + 2 tbsp Butter', '8 tsp Oil', '3 pinch Salt']);
});

it('says when more is needed than the amounts, and leaves out tap water', () => {
	const recipe = recipeWith(
		[use('salt', 0.5, 'tsp'), use('water', 2, 'l'), use('rose water', 5, 'ml')],
		[use('salt', null, null), use('pasta cooking water', 60, 'ml'), use('pepper', null, null)]
	);
	expect(listed(recipe)).toEqual(['½ tsp salt (more)', '5 ml rose water', 'pepper']);
});

it('says each note once, in the language shown', () => {
	const english = recipeWith([use('Milk', 1, 'l')], [use('milk', 1, 'l')], [use('Milk', 1, 'l')]);
	const notes = ['Hladno, 3,5 % maščobe', '3,5 % maščobe', 'Hladno, 3,5 % maščobe.'];
	const shown = recipeWith(
		...english.sections.map(({ ingredients: [milk] }, index) => [
			{ ...milk, name: 'Mleko', note: notes[index] }
		])
	);
	expect(shoppingList(shown, english, 1)).toMatchObject([
		{ name: 'Mleko', note: 'Hladno, 3,5 % maščobe' }
	]);
});

it('leaves out a note that is about only some of it', () => {
	const recipe = recipeWith(
		[use('Salt', 1, 'pinch')],
		[use('Salt', 1, 'pinch', { note: 'Only if the nuts are unsalted' })]
	);
	expect(shoppingList(recipe, recipe, 1)).toMatchObject([{ note: null }]);
});
