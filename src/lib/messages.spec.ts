import { expect, it } from 'vitest';
import { adjust, parseAmount, UnitSystem } from './amounts.ts';
import { messages } from './messages.ts';

it.each([
	[1, '1 porcija'],
	[2, '2 porciji'],
	[3, '3 porcije'],
	[4, '4 porcije'],
	[5, '5 porcij'],
	[11, '11 porcij'],
	[101, '101 porcija'],
	[102, '102 porciji']
])('counts %d servings in Slovenian', (count, expected) => {
	expect(messages.sl.servings(count)).toBe(expected);
});

it('puts the servings in the right case inside a Slovenian sentence', () => {
	expect(messages.sl.someAmountsStay(1)).toContain('za 1 porcijo in');
});

it.each([
	['1%tbsp', 1, '1 žlica', '1 žlico'],
	['1%tablespoon', 2, '2 žlici', '2 žlici'],
	['1%tsp', 5, '5 žličk', '5 žličk'],
	['1/2%tsp', 1, '½ žličke', '½ žličke'],
	['1%cup', 1.5, '1½ skodelice', '1½ skodelice'],
	['2-3%cloves', 1, '2–3 stroki', '2–3 stroke'],
	['=1%pinch', 4, '1 ščepec', '1 ščepec'],
	['28-35%minutes', 1, '28–35 min', '28–35 min'],
	['1.5%kg', 1, '1,5 kg', '1,5 kg'],
	['3', 1, '3', '3'],
	['2%sprigs', 1, '2 sprigs', '2 sprigs'],
	['a handful', 2, 'a handful', 'a handful']
])('writes %s × %s in Slovenian', (raw, factor, inList, inStep) => {
	const amount = adjust(parseAmount(raw)!, factor, UnitSystem.WRITTEN);
	expect(messages.sl.amount(amount)).toBe(inList);
	expect(messages.sl.amount(amount, true)).toBe(inStep);
});
