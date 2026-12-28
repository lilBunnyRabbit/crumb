<script lang="ts">
	import { untrack } from 'svelte';
	import { formatAmount, UnitSystem, type Amount } from '#lib/amounts.ts';
	import type { Recipe, RecipeImage, RecipeImages, Section } from '#lib/recipe.ts';
	import { hasPlainAmounts, timerMs } from '#lib/steps.ts';
	import ThemeToggle from '#lib/features/theme/theme-toggle.svelte';
	import CookMode from './cook-mode.svelte';
	import { timers, type NewCookTimer } from './cook-timers.svelte.ts';
	import { RecipeLayout } from './options.ts';
	import PhotoRow from './photo-row.svelte';
	import RecipeChart from './recipe-chart.svelte';
	import RecipeControls from './recipe-controls.svelte';
	import RecipePhoto from './recipe-photo.svelte';
	import RecipeSection from './recipe-section.svelte';

	interface Props {
		recipe: Recipe;
		images: RecipeImages;
		/** Set when the cover is an uploaded image, not an outside link. */
		cover: RecipeImage | undefined;
		slug: string;
		layout: RecipeLayout;
	}

	let { recipe, images, cover, slug, layout }: Props = $props();

	let servings = $state(untrack(() => recipe.servings));
	let system = $state<UnitSystem>(UnitSystem.WRITTEN);
	let cookIndex = $state(0);

	const factor = $derived(servings / recipe.servings);
	const someStepsStayAsWritten = $derived(
		(factor !== 1 || system !== 'written') &&
			recipe.sections.some((section) => hasPlainAmounts(section.steps))
	);

	const endPhotos = $derived(photosOf(null));

	const layouts = [
		{ value: RecipeLayout.PAGE, label: 'Recipe' },
		{ value: RecipeLayout.CHART, label: 'Chart' },
		{ value: RecipeLayout.COOK, label: 'Cook' }
	];

	function photosOf(section: Section | null) {
		return recipe.gallery.filter(({ sectionId }) => sectionId === (section?.id ?? null));
	}

	function timerFor(section: Section, step: string, time: Amount): NewCookTimer {
		return {
			id: [slug, section.id, step, formatAmount(time)].join('|'),
			name: section.name,
			detail: `${formatAmount(time)}, ${recipe.title}`,
			href: `/recipes/${slug}`,
			duration: timerMs(time) ?? 0
		};
	}
</script>

{#if layout === RecipeLayout.COOK}
	<CookMode
		{recipe}
		{images}
		{factor}
		{system}
		bind:index={cookIndex}
		closeHref="/recipes/{slug}"
		{timerFor}
	/>
{:else}
	<div class="mx-auto max-w-5xl sm:px-8 sm:pb-20 print:max-w-none print:p-0">
		<div
			class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-3 pt-4 sm:px-6 sm:pt-8 print:hidden"
		>
			<div class="flex items-center gap-1">
				<a
					href="/"
					class="grid h-11 place-items-center px-2 underline decoration-margin underline-offset-4 hover:text-ink"
				>
					All recipes
				</a>
				<ThemeToggle />
			</div>
			<nav class="flex gap-1.5" aria-label="Ways to read this recipe">
				{#each layouts as { value, label } (value)}
					<a
						href="?view={value}"
						data-sveltekit-reset={value === RecipeLayout.COOK ? undefined : 'false'}
						data-sveltekit-replacestate={value === RecipeLayout.COOK ? undefined : ''}
						aria-current={layout === value ? 'page' : undefined}
						class="grid h-11 place-items-center rounded-t-lg bg-shade px-5 hover:text-ink aria-[current]:bg-paper aria-[current]:font-bold aria-[current]:text-ink"
					>
						{label}
					</a>
				{/each}
			</nav>
		</div>

		<main
			class="bg-paper px-5 pt-8 pb-16 sm:rounded-sm sm:px-12 sm:pt-12 sm:shadow-card print:p-0 print:shadow-none"
		>
			<header
				class="flex flex-col gap-8 border-b-2 border-margin pb-6 md:flex-row md:items-center md:justify-between"
			>
				<div class="min-w-0">
					<h1
						class="font-display text-2xl leading-loose text-balance text-ink sm:text-4xl sm:leading-relaxed print:text-3xl"
					>
						{recipe.title}
					</h1>
					{#if recipe.description}
						<p class="mt-3 max-w-prose text-lg leading-relaxed text-pretty print:text-base">
							{recipe.description}
						</p>
					{/if}
				</div>
				<RecipePhoto
					src={cover?.url ?? recipe.imageUrl}
					alt={recipe.imageAlt ?? ''}
					width={cover?.width}
					height={cover?.height}
					class="aspect-4/3 w-full shrink-0 rounded-sm shadow-card md:w-80 print:w-60"
				/>
			</header>

			<div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-6 print:hidden">
				<RecipeControls bind:servings bind:system />
				<button
					type="button"
					class="h-11 rounded-md border border-ink px-5 text-ink hover:bg-shade"
					onclick={() => print()}
				>
					Print or save PDF
				</button>
			</div>

			<dl class="max-w-prose space-y-2 text-lg leading-relaxed print:mt-6 print:text-base">
				<div class="hidden print:block">
					<dt class="inline font-bold">Makes</dt>
					<dd class="inline">{servings} {servings === 1 ? 'serving' : 'servings'}</dd>
				</div>
				{#if recipe.time}
					<div>
						<dt class="inline font-bold">Takes</dt>
						<dd class="inline">{recipe.time}</dd>
					</div>
				{/if}
				{#if recipe.equipment.length}
					<div>
						<dt class="inline font-bold">You’ll need</dt>
						<dd class="inline">{recipe.equipment.join(', ')}</dd>
					</div>
				{/if}
			</dl>
			{#if someStepsStayAsWritten}
				<p class="mt-6 max-w-prose rounded-sm bg-shade px-5 py-4">
					Some steps in this recipe have amounts that can’t change. Those are for {recipe.servings}
					{recipe.servings === 1 ? 'serving' : 'servings'}, in the original units. The ingredient
					lists are right.
				</p>
			{/if}

			<div class="mt-12 space-y-16 print:mt-8 print:space-y-8">
				{#each recipe.sections as section (section.id)}
					{#if layout === RecipeLayout.CHART}
						<div class="print:hidden">
							<RecipeChart {section} photos={photosOf(section)} {images} {factor} {system} />
						</div>
					{/if}
					<!-- Always here, because paper gets the recipe layout whichever one is on screen. -->
					<div class={{ 'hidden print:block': layout === RecipeLayout.CHART }}>
						<RecipeSection
							{section}
							photos={photosOf(section)}
							{images}
							{factor}
							{system}
							ontimer={(step, time) => timers.start(timerFor(section, step, time))}
						/>
					</div>
				{/each}
				{#if recipe.notes}
					<section>
						<h2 class="break-after-avoid font-display text-xl leading-loose text-ink">Notes</h2>
						<p class="mt-4 max-w-prose text-lg leading-relaxed whitespace-pre-line print:text-base">
							{recipe.notes}
						</p>
					</section>
				{/if}
				{#if endPhotos.length}
					<section>
						<h2 class="break-after-avoid font-display text-xl leading-loose text-ink">Photos</h2>
						<PhotoRow photos={endPhotos} {images} class="mt-4" />
					</section>
				{/if}
			</div>
		</main>
	</div>
{/if}
