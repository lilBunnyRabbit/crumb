import { adjust, formatQuantity, type Amount, type UnitSystem } from '#lib/amounts.ts';
import type { Ingredient } from '#lib/recipe.ts';

export function ingredientAmount(
	{ quantity, unit, fixed }: Ingredient,
	factor: number,
	system: UnitSystem,
	format: (amount: Amount) => string
): string {
	const written = {
		values: quantity === null ? [] : [quantity],
		text: quantity === null ? '' : formatQuantity(quantity, unit ?? ''),
		unit: unit ?? '',
		fixed
	};
	return format(adjust(written, factor, system));
}
