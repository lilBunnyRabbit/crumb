<script lang="ts">
	import { page } from '$app/state';
	import type { UnitSystem } from '#lib/amounts.ts';
	import { sectionChart } from '#lib/chart.ts';
	import { messages } from '#lib/messages.ts';
	import type { GalleryPhoto, RecipeImages, Section } from '#lib/recipe.ts';
	import { ingredientAmount } from './ingredient-amount.ts';
	import PhotoRow from './photo-row.svelte';
	import StepText from './step-text.svelte';

	interface Props {
		section: Section;
		/** The same section in English, which places the ingredients. */
		english: Section;
		photos: GalleryPhoto[];
		images: RecipeImages;
		factor: number;
		system: UnitSystem;
	}

	let { section, english, photos, images, factor, system }: Props = $props();
	const t = $derived(messages[page.data.lang]);
	const chart = $derived(sectionChart(section, english));
	const looseSteps = $derived(chart ? chart.prep : section.steps);
</script>

<section>
	<h2 class="font-display text-xl leading-loose text-balance text-ink">{section.name}</h2>
	<PhotoRow {photos} {images} class="mt-4 mb-8" />
	{#if looseSteps.length}
		<ol class="mt-4 max-w-prose list-decimal space-y-3 pl-5 leading-relaxed">
			{#each looseSteps as step, index (index)}
				<li><StepText {step} {factor} {system} /></li>
			{/each}
		</ol>
	{/if}
	{#if chart}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users need focus to scroll it) -->
		<div
			class="mt-5 overflow-x-auto"
			tabindex="0"
			role="region"
			aria-label={t.chartOf(section.name)}
		>
			<table class="min-w-max border-collapse text-sm leading-normal">
				<tbody>
					{#each chart.rows as { ingredient, step: usedIn }, row (ingredient.id)}
						<tr>
							<th
								scope="row"
								colspan={usedIn + 1}
								class="max-w-40 min-w-36 border border-rule bg-shade px-3 py-2.5 text-left font-normal sm:max-w-none sm:min-w-52 sm:px-4"
							>
								<strong class="text-ink">
									{ingredientAmount(ingredient, factor, system, t.amount)}
								</strong>
								{ingredient.name}
								{#if ingredient.note}
									<span class="block text-xs opacity-80">{ingredient.note}</span>
								{/if}
							</th>
							{#if row === 0}
								{#each chart.steps as { step, rows }, index (index)}
									<td
										rowspan={rows}
										class="max-w-64 min-w-48 border border-rule px-3 py-2.5 sm:px-4"
									>
										<StepText {step} {factor} {system} />
									</td>
								{/each}
							{/if}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
