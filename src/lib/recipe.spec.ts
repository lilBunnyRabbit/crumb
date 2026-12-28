import { describe, expect, it } from 'vitest';
import {
	applyRecipePatch,
	imageReferences,
	parseRecipe,
	readStoredRecipe,
	slugify,
	uploadedImageId
} from './recipe.ts';

const SITE = 'https://crumb.example';
const [PHOTO, DIAGRAM, COVER] = [1, 2, 3].map((n) => `${n}9f25166-19a4-4a46-937b-28edcf4e5269`);
const coverUrl = `${SITE}/images/${COVER}.webp`;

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
		const recipe = parseRecipe(cake, SITE);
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
		expect(() => parseRecipe(input, SITE)).toThrow(message);
	});
});

describe('applyRecipePatch', () => {
	const current = parseRecipe(cake, SITE);
	const [ganache, sponge] = current.sections;

	it('changes one ingredient and leaves everything else, IDs included', () => {
		const [cream, salt] = ganache.ingredients;
		const next = applyRecipePatch(
			current,
			{
				sectionUpdates: [{ id: ganache.id, ingredients: [{ ...cream, quantity: 300 }, salt] }]
			},
			SITE
		);
		const expected = structuredClone(current);
		expected.sections[0].ingredients[0].quantity = 300;
		expect(next).toEqual(expected);
	});

	it('clears a field with null and keeps the ones left out', () => {
		const next = applyRecipePatch({ ...current, time: '1 h', notes: 'x' }, { notes: null }, SITE);
		expect(next).toMatchObject({ notes: null, time: '1 h' });
	});

	it.each([
		['sectionUpdates[0].id', { sectionUpdates: [{ id: 'nope', name: 'x' }] }],
		['not both', { sections: [sponge], sectionUpdates: [{ id: sponge.id }] }],
		['sections[1].id', { sections: [sponge, sponge] }]
	])('rejects %s', (message, patch) => {
		expect(() => applyRecipePatch(current, patch, SITE)).toThrow(message);
	});
});

describe('photos', () => {
	const photo = { imageId: PHOTO, role: 'gallery', alt: 'A slice' };
	const diagram = { imageId: DIAGRAM, role: 'instruction', alt: 'The layers' };
	const current = parseRecipe(
		{ ...cake, imageUrl: coverUrl, imageAlt: 'The cake', gallery: [photo, diagram] },
		SITE
	);
	const [ganache, sponge] = current.sections;
	const patch = (value: unknown, from = current) => applyRecipePatch(from, value, SITE);

	it('recognizes only links to uploaded images on this site', () => {
		expect(uploadedImageId(coverUrl, SITE)).toBe(COVER);
		expect(uploadedImageId(`${SITE}/images/${COVER}/thumb.webp`, SITE)).toBe(COVER);
		expect(uploadedImageId(`https://other.example/images/${COVER}.webp`, SITE)).toBeNull();
		expect(uploadedImageId(null, SITE)).toBeNull();
	});

	it('accepts links to its own images from a local http site, but no other http link', () => {
		const local = 'http://localhost:5173';
		const url = `${local}/images/${COVER}.webp`;
		expect(parseRecipe({ ...cake, imageUrl: url }, local).imageUrl).toBe(url);
		expect(() => parseRecipe({ ...cake, imageUrl: url }, SITE)).toThrow('recipe.imageUrl');
	});

	it('keeps the order and drops the fields that reads add', () => {
		const resolved = { url: 'x', thumbnailUrl: 'y', width: 1, height: 1 };
		const next = patch({ gallery: current.gallery.map((item) => ({ ...item, ...resolved })) });
		expect(next).toEqual(current);
		expect(next.gallery.map(({ imageId }) => imageId)).toEqual([PHOTO, DIAGRAM]);
	});

	it('leaves the photos alone in an unrelated edit, and the rest alone in a gallery edit', () => {
		expect(patch({ notes: 'x' })).toEqual({ ...current, notes: 'x' });
		expect(patch({ gallery: [] })).toEqual({ ...current, gallery: [] });
	});

	it('clears the alt text of a replaced cover, and keeps it for the same one', () => {
		expect(patch({ imageUrl: coverUrl }).imageAlt).toBe('The cake');
		expect(patch({ imageUrl: 'https://a.example/b.jpg' }).imageAlt).toBeNull();
		expect(patch({ imageUrl: 'https://a.example/b.jpg', imageAlt: 'New' }).imageAlt).toBe('New');
		expect(patch({ imageUrl: null })).toEqual({ ...current, imageUrl: null, imageAlt: null });
	});

	it('refuses to remove a section that a photo still points to', () => {
		const linked = patch({ gallery: [{ ...diagram, sectionId: sponge.id }] });
		expect(() => patch({ sections: [ganache] }, linked)).toThrow('recipe.gallery[0].sectionId');
		expect(patch({ sections: [ganache], gallery: [diagram] }, linked).sections).toHaveLength(1);
	});

	it.each([
		['gallery[0].alt', [{ ...photo, alt: '' }]],
		['gallery[0].role', [{ ...photo, role: 'cover' }]],
		['gallery[0].sectionId', [{ ...photo, sectionId: 'nope' }]],
		['gallery[1].imageId: expected each image only once', [photo, photo]],
		['gallery[0].imageId: expected an image other than the cover', [{ ...photo, imageId: COVER }]],
		['unknown field "key"', [{ ...photo, key: 'x' }]]
	])('rejects %s', (message, gallery) => {
		expect(() => patch({ gallery })).toThrow(message);
	});

	it('lists every image with the place that names it', () => {
		const steps = ['Bake.', `Fold. !Folded{${PHOTO}}`];
		const recipe = patch({ sectionUpdates: [{ id: sponge.id, steps }] });
		expect(imageReferences(recipe, SITE)).toEqual([
			{ path: 'recipe.imageUrl', imageId: COVER },
			{ path: 'recipe.gallery[0].imageId', imageId: PHOTO },
			{ path: 'recipe.gallery[1].imageId', imageId: DIAGRAM },
			{ path: 'recipe.sections[1].steps[1]', imageId: PHOTO }
		]);
	});

	it('lets an unrelated edit pass when an old step only looks like a photo', () => {
		const old = structuredClone(current);
		old.sections[1].steps = ['Careful! Serve {warm}.'];
		expect(patch({ notes: 'x' }, old)).toEqual({ ...old, notes: 'x' });
	});

	it('names a step with a broken photo marker', () => {
		const steps = ['Fold. !Folded{photo-1}'];
		expect(() => patch({ sectionUpdates: [{ id: sponge.id, steps }] })).toThrow(
			'recipe.sections[1].steps[0]: expected a photo as !alt text{imageId}, got "!Folded{photo-1}"'
		);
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
		imageAlt: null,
		gallery: [],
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
