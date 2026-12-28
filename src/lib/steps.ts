import { parseAmount, parseNumber, type Amount } from './amounts.ts';

export type StepPart =
	| { kind: 'text'; text: string }
	| { kind: 'ingredient' | 'tool' | 'time'; name: string; amount: Amount | null };

const KINDS = { '@': 'ingredient', '#': 'tool', '~': 'time' } as const;

// Unlike Cooklang, the braces are required: a bare @, # or ~ in ordinary prose stays text.
const MARKER = /([@#~])([^@#~{}\n]*)\{([^{}\n]*)\}/g;

export interface StepPhoto {
	imageId: string;
	alt: string;
}

// Only a real image ID makes a photo, so an exclamation mark in ordinary prose stays text.
const PHOTO = /\s*!([^!{}\n]*[^!{}\s])\{([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})\}/g;

// Alt text with @, # or ~ only counts when the braces hold something like an ID: `Hot! Add @milk{80%g}` is fine.
const BROKEN_PHOTO = /![^!@#~{}\n]*\{[^{}\n]*\}|![^!{}\n]*\{[^{}\n]*-\w{4}-[^{}\n]*\}/;

/** The photos of a step, written as `!alt text{imageId}`. */
export function stepPhotos(step: string): StepPhoto[] {
	return [...step.matchAll(PHOTO)].map(([, alt, imageId]) => ({ imageId, alt: alt.trim() }));
}

/** Something in the step that was meant as a photo but has no alt text or a malformed image ID. */
export function photoProblem(step: string): string | null {
	return step.replace(PHOTO, '').match(BROKEN_PHOTO)?.[0] ?? null;
}

/** What a translated step has to repeat: every marker without its name, in a fixed order. */
export function stepMarkers(step: string): string[] {
	return [
		...stepPhotos(step).map(({ imageId }) => `!{${imageId}}`),
		...[...step.replace(PHOTO, '').matchAll(MARKER)].map(
			([, sigil, , amount]) => `${sigil}{${amount.trim()}}`
		)
	].sort();
}

/** The step's prose in parts. Photos are left out: they are shown below the text. */
export function parseStep(stepWithPhotos: string): StepPart[] {
	const step = stepWithPhotos.replace(PHOTO, '').trim();
	const parts: StepPart[] = [];
	let end = 0;
	for (const match of step.matchAll(MARKER)) {
		const [marker, sigil, name, amount] = match;
		if (match.index > end) parts.push({ kind: 'text', text: step.slice(end, match.index) });
		parts.push({
			kind: KINDS[sigil as keyof typeof KINDS],
			name: name.trim(),
			amount: parseAmount(amount)
		});
		end = match.index + marker.length;
	}
	if (end < step.length) parts.push({ kind: 'text', text: step.slice(end) });
	return parts;
}

const PLAIN_AMOUNT = /\d\s*(mg|g|kg|oz|lbs?|ml|cl|dl|l|tsp|tbsp|cups?)\b/i;

/** Whether a step has an amount outside a marker, which scaling and unit conversion cannot change. */
export function hasPlainAmounts(steps: string[]): boolean {
	return steps
		.flatMap(parseStep)
		.some((part) => part.kind === 'text' && PLAIN_AMOUNT.test(part.text));
}

/** The step as plain prose, without markers or amounts. */
export function stepText(step: string): string {
	return parseStep(step)
		.map((part) => (part.kind === 'text' ? part.text : part.name))
		.join('');
}

/** Measuring units as they are written in prose, in English and in every form Slovenian gives them. */
const PROSE_UNITS: [unit: string, pattern: string][] = [
	['mg', 'mg|milligrams?|miligram\\p{L}*'],
	['g', 'gr?|gram\\p{L}*'],
	['kg', 'kg|kilogram\\p{L}*'],
	['fl oz', 'fl\\.? oz|fluid ounces?'],
	['oz', 'oz|ounces?|unč\\p{L}*'],
	['lb', 'lbs?|pounds?|funt\\p{L}*'],
	['ml', 'ml|millilit(?:er|re)s?|mililit\\p{L}*'],
	['cl', 'cl|centilit\\p{L}*'],
	['dl', 'dl|decilit\\p{L}*'],
	['l', 'l|lit(?:er|re)s?|lit(?:e)?r\\p{L}*'],
	['tsp', 'tsps?|teaspoons?|(?:(?:čajn|mal)\\p{L}* )*žličk\\p{L}*|(?:čajn|mal)\\p{L}* žlic\\p{L}*'],
	['tbsp', 'tbsps?|tablespoons?|(?:(?:velik|jediln|jušn)\\p{L}* )*žlic\\p{L}*'],
	['cup', 'cups?|skodelic\\p{L}*'],
	['pt', 'pts?|pints?|pint(?:[aei]|o(?! beans?)|am|ah)'],
	['qt', 'qts?|quarts?|kvart\\p{L}*'],
	['°C', '[°º˚]? ?C|(?:degrees?|stopinj\\p{L}*) (?:C|Celsius|Celzij\\p{L}*)'],
	['°F', '[°º˚]? ?F|(?:degrees?|stopinj\\p{L}*) (?:F|Fahrenheit\\p{L}*)'],
	['mm', 'mm|millimet(?:er|re)s?|milimet\\p{L}*'],
	['cm', 'cm|centimet\\p{L}*'],
	['in', 'inch(?:es)?|palc\\p{L}*'],
	['s', 'secs?|seconds?|sekund\\p{L}*'],
	['min', 'mins?|minut\\p{L}*'],
	['h', 'h|hrs?|hours?|ur(?:[aeio]|ah|ama|ami|n\\p{L}*)?']
];
const PROSE_UNIT = PROSE_UNITS.map(
	([unit, pattern]) => [unit, new RegExp(`^(?:${pattern})$`, 'iu')] as const
);

const NUMBER = '[-−]?(?:\\d+ \\d+/\\d+|\\d+/\\d+|\\d* ?[¼½¾⅐-⅞]|\\d+(?:[.,]\\d+){0,3})';
const PROSE_AMOUNT = new RegExp(
	`(?<![\\p{L}\\d])(?:(${NUMBER}) ?(?:[-–—]|to|do|or|ali) ?)?(${NUMBER})[ -]?(${PROSE_UNITS.map(([, pattern]) => pattern).join('|')})(?!\\p{L})`,
	'giu'
);
const MINUS = /(?<!\d ?)(?:(?<!\p{L})minus |–)(?=\d)/giu;
const BETWEEN = /(?<!\p{L})(?:between|med) (\S+) (?:and|in) (?=\d)/giu;

// The sides of a size share one unit. A single digit is left out, because "2 x 20 cm" can be two tins.
const SIDE = new RegExp(
	`(?<![\\d.,/])(\\d{2,}(?:[.,]\\d+)?) ?[x×] ?(?=(?:(?:${NUMBER}) ?[x×] ?)?(?:${NUMBER})[ -]?(cm|mm|centimet|mil+imet))`,
	'giu'
);
const SMALL_UNITS = ['mg', 'g', 'ml'];

function proseNumber(signed: string, unit: string): number | null {
	const text = signed.replace(/^[-−]/, '');
	if (text !== signed) {
		const value = proseNumber(text, unit);
		return value && -value;
	}
	// 1,000 g and 1.000 g are both a thousand, but 1,250 kg is one and a quarter.
	if (SMALL_UNITS.includes(unit) && /^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(text)) {
		return Number(text.replace(/[.,]/g, ''));
	}
	const plain = text.replace(/ ?([¼½¾⅐-⅞])/u, (_, part) => ` ${part.normalize('NFKC')}`);
	return parseNumber(plain.replace('⁄', '/').trim());
}

/**
 * The measured amounts in a step's prose, outside the markers, written the same way for every language:
 * "28–35 minut" gives `28 min` and `35 min`. Numbers without a measuring unit are left out.
 */
export function proseAmounts(step: string): Set<string> {
	const prose = stepText(step)
		.replace(/\s+/g, ' ')
		.replace(MINUS, '-')
		.replace(BETWEEN, '$1–')
		.replace(SIDE, (_, side, unit) => `${side} ${/^m/i.test(unit) ? 'mm' : 'cm'}, `);
	const amounts = new Set<string>();
	for (const [, from, to, written] of prose.matchAll(PROSE_AMOUNT)) {
		const unit = PROSE_UNIT.find(([, pattern]) => pattern.test(written))![0];
		for (const number of [from, to]) {
			const value = number && proseNumber(number.trim(), unit);
			if (value) amounts.add(`${Number(value.toFixed(3))} ${unit}`);
		}
	}
	return amounts;
}

const MINUTE = 60_000;
const TIME_UNITS: [pattern: RegExp, ms: number, symbol: string][] = [
	[/^s(ec(ond)?s?)?$/i, 1000, 's'],
	[/^m(in(ute)?s?)?$/i, MINUTE, 'min'],
	[/^h((ou)?rs?)?$/i, 60 * MINUTE, 'h']
];

/** The international symbol of a time unit, which needs no plural or case. */
export function timeSymbol(unit: string): string | undefined {
	return TIME_UNITS.find(([pattern]) => pattern.test(unit))?.[2];
}

/** How long to set a timer for: the short end of a range, so nothing burns. */
export function timerMs({ values, unit }: Amount): number | null {
	const scale = TIME_UNITS.find(([pattern]) => pattern.test(unit))?.[1];
	return scale && values.length ? values[0] * scale : null;
}
