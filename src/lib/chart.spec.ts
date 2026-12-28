import { expect, it } from 'vitest';
import { sectionChart } from './chart.ts';
import { parseRecipe } from './recipe.ts';

const section = (names: string[], steps: string[]) =>
	parseRecipe(
		{
			title: 'Cake',
			servings: 1,
			sections: [{ name: 'Sponge', ingredients: names.map((name) => ({ name })), steps }]
		},
		'https://crumb.example'
	).sections[0];

it('puts each ingredient at the first step that names it, with or without markers', () => {
	const chart = sectionChart(
		section(
			['Plain flour (T500)', 'Large eggs, at room temperature', 'Fine salt', 'Rose water'],
			[
				'Heat the oven to 165°C.',
				'Whisk the @eggs{3}.',
				'Fold in the flour and @fine salt{1%pinch}.',
				'Bake.'
			]
		)
	)!;
	// Rose water is in no step, so it goes in at the very start and nothing is left out.
	expect(chart.rows.map(({ ingredient, step }) => [ingredient.name, step])).toEqual([
		['Rose water', 0],
		['Large eggs, at room temperature', 1],
		['Plain flour (T500)', 2],
		['Fine salt', 2]
	]);
	expect(chart.steps.map(({ rows }) => rows)).toEqual([1, 2, 4, 4]);
});

it('keeps steps before the first ingredient as preparation', () => {
	const chart = sectionChart(section(['Butter'], ['Heat the oven.', 'Melt the butter.']))!;
	expect(chart).toMatchObject({ prep: ['Heat the oven.'], steps: [{ rows: 1 }] });
});

it('has no chart for a section without ingredients', () => {
	expect(sectionChart(section([], ['Stack the layers.']))).toBeNull();
});
