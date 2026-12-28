import { expect, it } from 'vitest';
import { parseAmount } from './amounts.ts';
import { hasPlainAmounts, parseStep, timerMs } from './steps.ts';

it('splits a step into text, ingredients, tools and times', () => {
	const parts = parseStep('Heat @whipping cream{80%g} in a #pan{} for ~{2-3%minutes}.');
	expect(parts.map((part) => (part.kind === 'text' ? part.text : [part.kind, part.name]))).toEqual([
		'Heat ',
		['ingredient', 'whipping cream'],
		' in a ',
		['tool', 'pan'],
		' for ',
		['time', ''],
		'.'
	]);
});

it('leaves prose without braces alone', () => {
	const step = 'Rest ~10 minutes @ room temperature.';
	expect(parseStep(step)).toEqual([{ kind: 'text', text: step }]);
});

it.each([
	['28-35%minutes', 28 * 60_000],
	['1%hour', 3_600_000],
	['30%sec', 30_000],
	['overnight', null],
	['2%days', null]
])('sets a timer for %s', (raw, expected) => {
	expect(timerMs(parseAmount(raw)!)).toBe(expected);
});

it.each([
	['Heat 80 g of the cream.', true],
	['Heat @cream{80%g}.', false],
	['Line a 20 cm tin and bake at 165°C for 5 minutes.', false]
])('finds amounts that cannot scale in %s', (step, expected) => {
	expect(hasPlainAmounts([step])).toBe(expected);
});
