import { describe, expect, it } from 'vitest';
import { applyRecipePatch, parseRecipe, readStoredRecipe, slugify } from './recipe.ts';

const cake = {
	title: ' Pistachio cake ',
	servings: 12,
	sections: [
		{
			name: 'Ganache',
			ingredients: [
				{ name: 'Cream', quantity: 250, unit: 'ml' },
				{ name: 'Salt', quantity: null }
			],
			steps: ['Heat the @cream{250%ml}.']
		},
		{ name: 'Sponge', ingredients: [], steps: ['Bake.'] }
	]
};

describe('parseRecipe', () => {
	it('trims text, fills optional fields and gives every item its own ID', () => {
		const recipe = parseRecipe(cake);
		expect(recipe).toMatchObject({ title: 'Pistachio cake', notes: null, tags: [] });
		expect(recipe.sections[0].ingredients[1]).toMatchObject({
			unit: null,
			note: null,
			fixed: false
		});
		const ids = recipe.sections.flatMap((s) => [s.id, ...s.ingredients.map((i) => i.id)]);
		expect(new Set(ids).size).toBe(4);
	});

	it.each([
		['recipe: expected an object', null],
		['recipe: unknown field "author"', { ...cake, author: 'x' }],
		['recipe.title', { ...cake, title: '  ' }],
		['recipe.servings', { ...cake, servings: 1.5 }],
		['recipe.imageUrl', { ...cake, imageUrl: 'javascript:alert(1)' }],
		['recipe.sections', { ...cake, sections: [] }],
		['recipe.sections[0].id', { ...cake, sections: [{ ...cake.sections[0], id: 'mine' }] }],
		[
			'recipe.sections[0].ingredients[0].quantity',
			{
				...cake,
				sections: [{ name: 'A', ingredients: [{ name: 'Cream', quantity: '250' }], steps: [] }]
			}
		]
	])('names the invalid field: %s', (message, input) => {
		expect(() => parseRecipe(input)).toThrow(message);
	});
});

describe('applyRecipePatch', () => {
	const current = parseRecipe(cake);
	const [ganache, sponge] = current.sections;

	it('changes one ingredient and leaves everything else, IDs included', () => {
		const [cream, salt] = ganache.ingredients;
		const next = applyRecipePatch(current, {
			sectionUpdates: [{ id: ganache.id, ingredients: [{ ...cream, quantity: 300 }, salt] }]
		});
		const expected = structuredClone(current);
		expected.sections[0].ingredients[0].quantity = 300;
		expect(next).toEqual(expected);
	});

	it('clears a field with null and keeps the ones left out', () => {
		const next = applyRecipePatch({ ...current, time: '1 h', notes: 'x' }, { notes: null });
		expect(next).toMatchObject({ notes: null, time: '1 h' });
	});

	it.each([
		['sectionUpdates[0].id', { sectionUpdates: [{ id: 'nope', name: 'x' }] }],
		['not both', { sections: [sponge], sectionUpdates: [{ id: sponge.id }] }],
		['sections[1].id', { sections: [sponge, sponge] }]
	])('rejects %s', (message, patch) => {
		expect(() => applyRecipePatch(current, patch)).toThrow(message);
	});
});

it('fills in fields that older saved recipes lack', () => {
	const old = {
		title: 'Old',
		servings: 2,
		notes: 'n',
		sections: [{ id: 's', name: 'A', ingredients: [{ id: 'i', name: 'Egg' }], steps: [] }]
	};
	expect(readStoredRecipe(JSON.stringify(old))).toMatchObject({
		notes: 'n',
		equipment: [],
		sections: [{ ingredients: [{ id: 'i', note: null, fixed: false }] }]
	});
});

it.each([
	['Crème brûlée!', 'creme-brulee'],
	['Čokoladna torta', 'cokoladna-torta'],
	['抹茶', 'recipe']
])('slugifies %s', (title, slug) => {
	expect(slugify(title)).toBe(slug);
});
