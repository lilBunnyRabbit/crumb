import { describe, expect, it } from 'vitest';
import { sectionChart } from './chart.ts';
import { applyRecipePatch, parseRecipe, readStoredRecipe, type Recipe } from './recipe.ts';
import { missingTranslations, translateRecipe } from './translations.ts';

const SITE = 'https://crumb.example';
const PHOTO = '19f25166-19a4-4a46-937b-28edcf4e5269';

const cake = {
	title: 'Honey cake',
	description: 'Soft.',
	gallery: [{ imageId: PHOTO, role: 'gallery', alt: 'A slice' }],
	servings: 8,
	time: '2 hours',
	equipment: ['Tin', 'Whisk'],
	sections: [
		{
			name: 'Sponge',
			ingredients: [
				{ name: 'Honey', quantity: 80, unit: 'g' },
				{ name: 'Flour', quantity: 200, unit: 'g', note: 'sifted' }
			],
			steps: [
				'Heat the oven.',
				`Warm the @honey{80%g} for ~{2-3%minutes}. !Runny honey{${PHOTO}}`,
				'Fold in the @flour{200%g}.'
			]
		},
		{ name: 'Icing', ingredients: [], steps: ['Ice it.'] }
	]
};

const sl = {
	title: 'Medena torta',
	description: 'Mehka.',
	gallery: [{ imageId: PHOTO, alt: 'Kos torte' }],
	time: '2 uri',
	equipment: ['Pekač', 'Metlica'],
	sections: [
		{
			name: 'Biskvit',
			ingredients: [{ name: 'Med' }, { name: 'Moka', note: 'presejana' }],
			steps: [
				'Segrej pečico.',
				`~{2-3%minutes} segrevaj @med{80%g}. !Tekoč med{${PHOTO}}`,
				'Vmešaj @moko{200%g}.'
			]
		},
		{ name: 'Glazura', steps: ['Prelij z glazuro.'] }
	]
};

const current = parseRecipe({ ...cake, translations: { sl } }, SITE);
const [sponge, icing] = current.sections;
const [honey, flour] = sponge.ingredients;
const patch = (value: unknown, from = current) => applyRecipePatch(from, value, SITE);
const patchSl = (value: unknown, from = current) => patch({ translations: { sl: value } }, from);
const missing = (recipe: Recipe) => missingTranslations(recipe).sl;

it('saves a new recipe with its translation by position, complete and with the right IDs', () => {
	expect(missing(current)).toEqual([]);
	expect(current.translations?.sl?.sections[0]).toMatchObject({
		id: sponge.id,
		ingredients: [
			{ id: honey.id, name: 'Med', note: null },
			{ id: flour.id, name: 'Moka', note: 'presejana' }
		]
	});
	expect(translateRecipe(current, 'sl')).toMatchObject({
		title: 'Medena torta',
		servings: 8,
		gallery: [{ imageId: PHOTO, role: 'gallery', alt: 'Kos torte' }],
		sections: [
			{ id: sponge.id, name: 'Biskvit', ingredients: [{ name: 'Med', quantity: 80 }, {}] },
			{ id: icing.id, steps: ['Prelij z glazuro.'] }
		]
	});
});

it('leaves a recipe without translations exactly as it was', () => {
	const plain = parseRecipe(cake, SITE);
	const json = JSON.stringify(plain);
	expect(json).not.toContain('translations');
	expect(JSON.stringify(patch({}, readStoredRecipe(json)))).toBe(json);
	expect(translateRecipe(plain, 'sl')).toBe(plain);
});

describe('a change to the English', () => {
	it('drops only the texts that changed, and shows those in English', () => {
		const steps = ['Heat the oven well.', ...sponge.steps.slice(1)];
		const next = patch({
			title: 'Honey layer cake',
			equipment: ['Whisk', 'Bowl'],
			sectionUpdates: [
				{
					id: sponge.id,
					steps,
					ingredients: [
						{ ...honey, quantity: 90 },
						{ ...flour, note: null }
					]
				}
			]
		});
		expect(missing(next)).toEqual(['title', 'equipment[1]', 'sections[0].steps[0]']);
		const shown = translateRecipe(next, 'sl');
		expect(shown).toMatchObject({ title: 'Honey layer cake', equipment: ['Metlica', 'Bowl'] });
		expect(shown.sections[0].steps.slice(0, 2)).toEqual([steps[0], sl.sections[0].steps[1]]);
		expect(shown.sections[0].ingredients).toMatchObject([
			{ name: 'Med', quantity: 90 },
			{ name: 'Moka', note: null }
		]);
	});

	it('keeps the translation with its section, ingredient and step when they move', () => {
		const [first, ...rest] = sponge.steps;
		const next = patch({
			sections: [
				icing,
				{ ...sponge, ingredients: [flour, honey], steps: [...rest, 'Cool.', first] }
			]
		});
		expect(missing(next)).toEqual(['sections[1].steps[2]']);
		expect(translateRecipe(next, 'sl').sections[1]).toMatchObject({
			name: 'Biskvit',
			ingredients: [{ name: 'Moka' }, { name: 'Med' }],
			steps: [sl.sections[0].steps[1], sl.sections[0].steps[2], 'Cool.', 'Segrej pečico.']
		});
	});

	it('takes the new translation from the same request', () => {
		const next = patch({ title: 'Cake', translations: { sl: { title: 'Torta' } } });
		expect(next).toEqual({
			...current,
			title: 'Cake',
			translations: { sl: { ...current.translations?.sl, title: 'Torta' } }
		});
	});

	it('translates a new section and a new ingredient by position', () => {
		const next = patch({
			sections: [
				{ ...sponge, ingredients: [honey, flour, { name: 'Salt' }] },
				icing,
				{ name: 'Glaze', ingredients: [], steps: [] }
			],
			translations: {
				sl: {
					sections: [
						{ id: sponge.id, ingredients: [{}, {}, { name: 'Sol' }] },
						{},
						{ name: 'Preliv' }
					]
				}
			}
		});
		expect(missing(next)).toEqual([]);
		expect(translateRecipe(next, 'sl').sections[2].name).toBe('Preliv');
	});
});

describe('a translation edit', () => {
	it('changes only the fields sent', () => {
		const next = patchSl({
			sections: [{ id: sponge.id, ingredients: [{ id: flour.id, name: 'Bela moka' }] }]
		});
		const expected = structuredClone(current);
		expected.translations!.sl!.sections[0].ingredients[1].name = 'Bela moka';
		expect(next).toEqual(expected);
	});

	it('goes back to English for null, and accepts what a read returned', () => {
		const next = patchSl({ time: null });
		expect(missing(next)).toEqual(['time']);
		expect(patchSl(next.translations?.sl, next)).toEqual(next);
	});

	it('removes the language with null, or when no text is left', () => {
		expect(patchSl(null).translations).toBeUndefined();
		const small = patchSl({ title: 'Torta' }, parseRecipe(cake, SITE));
		expect(patchSl({ title: null }, small).translations).toBeUndefined();
	});

	const withStep = (step: string) => ({
		sections: [{ id: sponge.id, steps: [null, step, null] }]
	});

	it.each([
		['unknown field "de"', { translations: { de: { title: 'Kuchen' } } }],
		['recipe.translations: expected an object', { translations: null }],
		['sl: unknown field "tags"', { translations: { sl: { tags: ['torta'] } } }],
		['sl.notes: expected null', { translations: { sl: { notes: 'Opomba' } } }],
		['sl.equipment: expected 2 items', { translations: { sl: { equipment: ['Pekač'] } } }],
		['sl.gallery[0].imageId', { translations: { sl: { gallery: [{ imageId: 'x', alt: 'y' }] } } }],
		['sl.sections[0].id', { translations: { sl: { sections: [{ id: 'x', name: 'y' }] } } }],
		['sl.sections[0].id: expected an ID, or', { translations: { sl: { sections: [{}] } } }],
		[
			'sl.sections[1].id: expected each item only once',
			{ translations: { sl: { sections: [{ id: icing.id }, { id: icing.id }] } } }
		],
		[
			'sl.sections[0].ingredients[0].id',
			{ translations: { sl: { sections: [{ id: icing.id, ingredients: [{ id: honey.id }] }] } } }
		],
		[
			'unknown field "quantity"',
			{
				translations: {
					sl: { sections: [{ id: sponge.id, ingredients: [{ id: honey.id, quantity: 1 }] }] }
				}
			}
		],
		[
			`steps[1]: expected the markers of the English step, !{${PHOTO}} @{80%g} ~{2-3%minutes}, got @{8%g}`,
			{ translations: { sl: withStep('Segrej @med{8%g}.') } }
		]
	])('rejects %s', (message, value) => {
		expect(() => patch(value)).toThrow(message);
	});
});

describe('amounts in the text of a step', () => {
	const water = parseRecipe(
		{
			title: 'Dough',
			servings: 1,
			sections: [
				{ name: 'Yeast', ingredients: [], steps: ['Wait.'] },
				{
					name: 'Dough',
					ingredients: [],
					steps: ['Mix.', 'Add 300 ml water, cut in two halves and bake 28–35 minutes at 165°C.']
				}
			]
		},
		SITE
	);
	const send = (step: string) =>
		patchSl({ sections: [{ id: water.sections[1].id, steps: [null, step] }] }, water);

	it('may come in another order and in Slovenian units', () => {
		const step =
			'Dodaj 300 mililitrov vode, razreži na dve polovici in peci na 165 °C 28–35 minut.';
		expect(translateRecipe(send(step), 'sl').sections[1].steps[1]).toBe(step);
	});

	it.each([
		[
			'Dodaj 500 ml vode in peci 28–35 minut na 165 °C.',
			'missing 300 ml; not in the English 500 ml'
		],
		[
			'Dodaj 300 ml vode in peci 25–35 minut na 165 °C.',
			'missing 28 min; not in the English 25 min'
		],
		['Dodaj 300 ml vode in peci 28–35 minut.', 'missing 165 °C'],
		['Dodaj 300 ml (250 g) vode in peci 28–35 minut na 165 °C.', 'not in the English 250 g']
	])('rejects %s', (step, difference) => {
		expect(() => send(step)).toThrow(
			`sl.sections[0].steps[1]: expected the amounts in the text of "Dough", step 2, with the same numbers and units: ${difference}`
		);
	});
});

it('places ingredients in the chart by the English, whatever case the translation uses', () => {
	const shown = translateRecipe(current, 'sl').sections[0];
	const chart = sectionChart(shown, sponge)!;
	expect(chart.prep).toEqual(['Segrej pečico.']);
	expect(chart.rows.map(({ ingredient, step }) => [ingredient.name, step])).toEqual([
		['Med', 0],
		['Moka', 1]
	]);
});
