import { expect, it } from 'vitest';
import { parseAmount } from './amounts.ts';
import {
	hasPlainAmounts,
	parseStep,
	photoProblem,
	proseAmounts,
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
	[
		'Bake for 28–35 minutes at 165°C.',
		'Peci 28–35 minut na 165 °C.',
		['28 min', '35 min', '165 °C']
	],
	['Bake 28 to 35 min.', 'Peci od 28 do 35 minut.', ['28 min', '35 min']],
	['Mix for 30 seconds.', 'Mešaj 30 sekund.', ['30 s']],
	['Roll it 2 inches thick.', 'Razvaljaj na 2 palca debelo.', ['2 in']],
	['Rest between 1 and 2 hours.', 'Počiva naj med 1 in 2 urama.', ['1 h', '2 h']],
	[
		'Heat to 165°C–170°C (330ºF).',
		'Segrej na 165–170 stopinj Celzija (330 °F).',
		['165 °C', '170 °C', '330 °F']
	],
	['Add 1.5 kg and 0.125 l.', 'Dodaj 1,5 kg in 0,125 litra.', ['1.5 kg', '0.125 l']],
	['Add 1,000 g.', 'Dodaj 1000 gramov.', ['1000 g']],
	['Add 1 1/2 cups.', 'Dodaj 1½ skodelice.', ['1.5 cup']],
	[
		'Add 2 teaspoons, then 3 tbsp.',
		'Dodaj 2 čajni žlički, nato 3 jedilne žlice.',
		['2 tsp', '3 tbsp']
	],
	[
		'Line a 20 cm tin with 5-mm strips.',
		'Obloži 20-centimetrski model s 5 mm trakovi.',
		['20 cm', '5 mm']
	],
	['Add 1.250 kg and 1,500 ml.', 'Dodaj 1,25 kg in 1500 ml.', ['1.25 kg', '1500 ml']],
	[
		'Add 3 tablespoons, then 2 tsp.',
		'Dodaj 3 velike žlice, nato 2 mali žlički.',
		['3 tbsp', '2 tsp']
	],
	['Pour in 2 pints.', 'Prilij 2 pinti.', ['2 pt']],
	['Roll to 20 x 30 x 1 cm.', 'Razvaljaj na 20 × 30 × 1 cm.', ['20 cm', '30 cm', '1 cm']],
	['Drain 2 x 400 g tins.', 'Odcedi 2 pločevinki po 400 g.', ['400 g']],
	['Divide between 2 x 20 cm tins.', 'Razdeli v 2 pekača po 20 cm.', ['20 cm']],
	['Drain 2 pinto bean tins.', 'Odcedi 2 pločevinki fižola.', []],
	['Freeze at -18°C.', 'Zamrzni pri −18 °C.', ['-18 °C']],
	['Freeze at –18°C.', 'Zamrzni pri minus 18 °C.', ['-18 °C']],
	['Bake 28-35 minutes.', 'Peci 28 - 35 minut.', ['28 min', '35 min']],
	['Start the 8-hour rest.', 'Začni 8-urni počitek.', ['8 h']],
	['Cut into 2 halves and 12 cupcakes.', 'Razreži na dve polovici in 12 kolačkov.', []],
	['Heat @cream{80%g} for ~{5%minutes}.', 'Segrevaj @smetano{80%g} ~{5%minutes}.', []]
])('reads the same amounts from %j and %j', (english, slovenian, expected) => {
	expect([...proseAmounts(english)].sort()).toEqual([...expected].sort());
	expect([...proseAmounts(slovenian)].sort()).toEqual([...expected].sort());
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
