<script lang="ts">
	import { adjust, formatAmount, formatQuantity, type UnitSystem } from '#lib/amounts.ts';
	import type { Ingredient, Section } from '#lib/recipe.ts';
	import { hasIngredientAmounts } from '#lib/steps.ts';
	import StepText from './step-text.svelte';

	interface Props {
		section: Section;
		servings: number;
		factor: number;
		system: UnitSystem;
	}

	let { section, servings, factor, system }: Props = $props();

	const adjusted = $derived(factor !== 1 || system !== 'written');
	const stepsStayAsWritten = $derived(adjusted && !hasIngredientAmounts(section.steps));

	function amountOf({ quantity, unit, fixed }: Ingredient): string {
		if (quantity === null) return unit ?? '';
		const text = formatQuantity(quantity, unit ?? '');
		return formatAmount(
			adjust({ values: [quantity], text, unit: unit ?? '', fixed }, factor, system)
		);
	}
</script>

<section class="border-t border-line pt-10">
	<h2 class="text-2xl font-semibold text-balance text-heading">{section.name}</h2>
	<div class="mt-6 grid gap-8 md:grid-cols-[18rem_1fr] md:gap-12">
		{#if section.ingredients.length}
			<ul class="self-start rounded-2xl bg-surface px-5 py-2">
				{#each section.ingredients as ingredient (ingredient.id)}
					<li class="flex items-baseline gap-4 border-b border-line py-3 last:border-0">
						<span class="w-18 shrink-0 font-mono text-sm text-ingredient">
							{amountOf(ingredient)}
						</span>
						<span class="min-w-0">
							{ingredient.name}
							{#if ingredient.note}
								<span class="block text-sm opacity-80">{ingredient.note}</span>
							{/if}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
		<div class="max-w-prose md:col-start-2">
			{#if stepsStayAsWritten && section.steps.length}
				<p class="mb-5 text-sm text-time">
					Amounts in these steps are as written, for {servings}
					{servings === 1 ? 'serving' : 'servings'}.
				</p>
			{/if}
			<ol class="space-y-6">
				{#each section.steps as step, index (index)}
					<li class="flex gap-4 leading-relaxed">
						<span
							class="grid size-7 shrink-0 place-items-center rounded-full bg-raised font-mono text-sm"
							aria-hidden="true"
						>
							{index + 1}
						</span>
						<p class="min-w-0 whitespace-pre-line"><StepText {step} {factor} {system} /></p>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</section>
