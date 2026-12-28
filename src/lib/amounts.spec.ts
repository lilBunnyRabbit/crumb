import { describe, expect, it } from 'vitest';
import { adjust, formatAmount, parseAmount, UnitSystem } from './amounts.ts';

const show = (raw: string, factor = 1, system: UnitSystem = UnitSystem.WRITTEN) =>
	formatAmount(adjust(parseAmount(raw)!, factor, system));

describe('scaling', () => {
	it.each([
		['200%g', 1.5, '300 g'],
		['1/2%tsp', 3, '1½ tsp'],
		['2-3%cloves', 2, '4–6 cloves'],
		['3', 0.5, '1½'],
		['0.5%tsp', 0.1, '0.05 tsp'],
		['1%g', 1 / 250, '0.004 g'],
		['=1%pinch', 4, '1 pinch'],
		['a handful', 4, 'a handful']
	])('%s × %s is %s', (raw, factor, expected) => {
		expect(show(raw, factor)).toBe(expected);
	});
});

describe('unit conversion', () => {
	it.each([
		['1%lb', UnitSystem.METRIC, '454 g'],
		['5%cups', UnitSystem.METRIC, '1.2 l'],
		['1%tsp', UnitSystem.METRIC, '1 tsp'],
		['500%g', UnitSystem.IMPERIAL, '1.1 lb'],
		['100%g', UnitSystem.IMPERIAL, '3.5 oz'],
		['15%ml', UnitSystem.IMPERIAL, '1 tbsp'],
		['3%g', UnitSystem.IMPERIAL, '⅛ oz'],
		['0.125%g', UnitSystem.IMPERIAL, '0.13 g'],
		['2%cloves', UnitSystem.IMPERIAL, '2 cloves']
	])('%s in %s is %s', (raw, system, expected) => {
		expect(show(raw, 1, system)).toBe(expected);
	});
});

it('reads empty braces as no amount', () => {
	expect(parseAmount('')).toBeNull();
});
