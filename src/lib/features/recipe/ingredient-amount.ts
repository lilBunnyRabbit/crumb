import { adjust, type Amount, type UnitSystem } from '#lib/amounts.ts';
import type { Ingredient } from '#lib/recipe.ts';
import { writtenAmount } from '#lib/shopping.ts';

export function ingredientAmount(
	ingredient: Ingredient,
	factor: number,
	system: UnitSystem,
	format: (amount: Amount) => string
): string {
	return format(adjust(writtenAmount(ingredient), factor, system));
}
