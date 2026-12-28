import { expect, it } from 'vitest';
import { hasIngredientAmounts, parseStep } from './steps.ts';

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
	expect(hasIngredientAmounts([step])).toBe(false);
});
