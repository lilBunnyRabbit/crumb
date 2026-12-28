import { adjust, formatAmount, formatQuantity, type UnitSystem } from '#lib/amounts.ts';
import type { Ingredient } from '#lib/recipe.ts';

export function ingredientAmount(
	{ quantity, unit, fixed }: Ingredient,
	factor: number,
	system: UnitSystem
): string {
	if (quantity === null) return unit ?? '';
	const written = {
		values: [quantity],
		text: formatQuantity(quantity, unit ?? ''),
		unit: unit ?? '',
		fixed
	};
	return formatAmount(adjust(written, factor, system));
}
