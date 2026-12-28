import { parseAmount, type Amount } from './amounts.ts';

export type StepPart =
	| { kind: 'text'; text: string }
	| { kind: 'ingredient' | 'tool' | 'time'; name: string; amount: Amount | null };

const KINDS = { '@': 'ingredient', '#': 'tool', '~': 'time' } as const;

// Unlike Cooklang, the braces are required: a bare @, # or ~ in ordinary prose stays text.
const MARKER = /([@#~])([^@#~{}\n]*)\{([^{}\n]*)\}/g;

export function parseStep(step: string): StepPart[] {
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

const MINUTE = 60_000;
const TIME_UNITS: [RegExp, number][] = [
	[/^s(ec(ond)?s?)?$/i, 1000],
	[/^m(in(ute)?s?)?$/i, MINUTE],
	[/^h((ou)?rs?)?$/i, 60 * MINUTE]
];

/** How long to set a timer for: the short end of a range, so nothing burns. */
export function timerMs({ values, unit }: Amount): number | null {
	const scale = TIME_UNITS.find(([pattern]) => pattern.test(unit))?.[1];
	return scale && values.length ? values[0] * scale : null;
}
