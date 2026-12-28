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

export function hasIngredientAmounts(steps: string[]): boolean {
	return steps.flatMap(parseStep).some((part) => part.kind === 'ingredient' && part.amount);
}
