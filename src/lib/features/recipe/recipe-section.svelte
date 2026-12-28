<script lang="ts">
	import type { Amount, UnitSystem } from '#lib/amounts.ts';
	import type { GalleryPhoto, RecipeImages, Section } from '#lib/recipe.ts';
	import { stepPhotos } from '#lib/steps.ts';
	import IngredientList from './ingredient-list.svelte';
	import PhotoRow from './photo-row.svelte';
	import StepText from './step-text.svelte';

	interface Props {
		section: Section;
		photos: GalleryPhoto[];
		images: RecipeImages;
		factor: number;
		system: UnitSystem;
		ontimer: (stepIndex: number, time: Amount) => void;
	}

	let { section, photos, images, factor, system, ontimer }: Props = $props();
</script>

<section>
	<h2 class="break-after-avoid font-display text-xl leading-loose text-balance text-ink">
		{section.name}
	</h2>
	<div
		class="mt-3 grid gap-8 md:grid-cols-[17rem_1fr] md:gap-12 print:mt-3 print:grid-cols-[14rem_1fr] print:gap-8"
	>
		{#if section.ingredients.length}
			<IngredientList ingredients={section.ingredients} {factor} {system} />
		{/if}
		<div class="min-w-0 space-y-8 md:col-start-2 print:col-start-2 print:space-y-4">
			<PhotoRow {photos} {images} />
			<ol class="max-w-prose space-y-6 print:space-y-3">
				{#each section.steps as step, index (index)}
					<li class="flex break-inside-avoid gap-2 sm:gap-5 print:gap-5">
						<span
							class="w-6 shrink-0 font-display text-lg leading-loose text-ink sm:text-right print:text-right"
							aria-hidden="true"
						>
							{index + 1}
						</span>
						<div class="min-w-0 flex-1">
							<p class="pt-0.5 text-lg leading-relaxed whitespace-pre-line print:text-base">
								<StepText {step} {factor} {system} ontimer={(time) => ontimer(index, time)} />
							</p>
							<PhotoRow photos={stepPhotos(step)} {images} class="mt-4 mb-2" />
						</div>
					</li>
				{/each}
			</ol>
		</div>
	</div>
</section>
