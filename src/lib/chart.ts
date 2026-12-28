import type { Ingredient, Section } from './recipe.ts';
import { stepText } from './steps.ts';

export interface ChartRow {
	ingredient: Ingredient;
	/** Index into `steps` of the step that takes this ingredient in. */
	step: number;
}

/** A section as a chart: ingredients down the side, and each step spans everything added so far. */
export interface SectionChart {
	/** Steps before any ingredient is used, such as heating the oven. */
	prep: string[];
	rows: ChartRow[];
	steps: { step: string; rows: number }[];
}

function words(text: string): string[] {
	return text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
}

/** The first step that names the ingredient best; one no step names goes in at the start. */
function findStep(ingredient: Ingredient, steps: Set<string>[]): number {
	const name = words(ingredient.name.split(',')[0]);
	const scores = steps.map((step) => name.filter((word) => step.has(word)).length);
	return Math.max(0, scores.indexOf(Math.max(...scores)));
}

export function sectionChart({ ingredients, steps }: Section): SectionChart | null {
	if (!ingredients.length || !steps.length) return null;
	const stepWords = steps.map((step) => new Set(words(stepText(step))));
	const placed = ingredients
		.map((ingredient) => ({ ingredient, step: findStep(ingredient, stepWords) }))
		.sort((a, b) => a.step - b.step);
	const first = placed[0].step;
	const rows = placed.map(({ ingredient, step }) => ({ ingredient, step: step - first }));
	return {
		prep: steps.slice(0, first),
		rows,
		steps: steps.slice(first).map((step, index) => ({
			step,
			rows: rows.filter((row) => row.step <= index).length
		}))
	};
}
