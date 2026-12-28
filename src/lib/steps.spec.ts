import { expect, it } from 'vitest';
import { parseAmount } from './amounts.ts';
import {
	hasPlainAmounts,
	parseStep,
	photoProblem,
	stepPhotos,
	stepText,
	timerMs
} from './steps.ts';

const ID = '09f25166-19a4-4a46-937b-28edcf4e5269';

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
	[`Fold gently !Smooth, 80 g of dough{${ID}} until smooth.`, 'Fold gently until smooth.'],
	[`Fold gently !Smooth, 80 g of dough{${ID}}.`, 'Fold gently.'],
	[`!Smooth, 80 g of dough{${ID}}\nFold gently.`, 'Fold gently.'],
	[`Careful! Fold it @ last.\n!Smooth, 80 g of dough{${ID}}`, 'Careful! Fold it @ last.']
])('takes the photo out of the prose in %j', (step, prose) => {
	expect(stepText(step)).toBe(prose);
	expect(stepPhotos(step)).toEqual([{ imageId: ID, alt: 'Smooth, 80 g of dough' }]);
	expect(hasPlainAmounts([step])).toBe(false);
	expect(photoProblem(step)).toBeNull();
});

it('does not take an exclamation mark for a photo', () => {
	const step = 'Careful! Add the @cream{1000-1200%g}, wait! Then #pan{}!';
	expect(stepPhotos(step)).toEqual([]);
	expect(photoProblem(step)).toBeNull();
	expect(stepText(step)).toBe('Careful! Add the cream, wait! Then pan!');
});

it.each([
	`!{${ID}}`,
	`! {${ID}}`,
	'!Dough{photo-1}',
	'!Dough{}',
	`!Tin #2 @ rest{${ID.slice(1)}}`,
	`!Tin #2{${ID}.webp}`,
	`!Tin #2{x${ID.slice(1)}}`,
	`!Tin #2{https://a.example/images/${ID}.webp}`
])('finds the broken photo marker %s', (marker) => {
	expect(photoProblem(`Fold. ${marker}`)).toBe(marker);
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
