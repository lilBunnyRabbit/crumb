<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { page } from '$app/state';
	import { formatAmount, UnitSystem, type Amount } from '#lib/amounts.ts';
	import { messages } from '#lib/messages.ts';
	import type { Language } from '#lib/language.ts';
	import type { Recipe, RecipeImage, RecipeImages, Section } from '#lib/recipe.ts';
	import { shoppingList } from '#lib/shopping.ts';
	import { hasPlainAmounts, timerMs } from '#lib/steps.ts';
	import LanguageSwitch from '#lib/features/language/language-switch.svelte';
	import ThemeToggle from '#lib/features/theme/theme-toggle.svelte';
	import { cookingNotes } from '#lib/features/notes/cooking-notes.svelte.ts';
	import NoteForm from '#lib/features/notes/note-form.svelte';
	import RecipeNotes from '#lib/features/notes/recipe-notes.svelte';
	import type { CookingNote } from '#lib/note.ts';
	import type { RecipeVersion } from '#lib/version.ts';
	import CookMode from './cook-mode.svelte';
	import { CookProgress } from './cook-progress.svelte.ts';
	import { timers, type NewCookTimer } from './cook-timers.svelte.ts';
	import { RecipeLayout } from './options.ts';
	import Expandable from './expandable.svelte';
	import PhotoRow from './photo-row.svelte';
	import PrintButton from './print-button.svelte';
	import RecipeChart from './recipe-chart.svelte';
	import RecipeControls from './recipe-controls.svelte';
	import RecipePhoto from './recipe-photo.svelte';
	import ShoppingList from './shopping-list.svelte';
	import RecipeSection from './recipe-section.svelte';
	import VersionPicker from './version-picker.svelte';

	interface Props {
		id: string;
		recipe: Recipe;
		/** The same recipe in English, whatever language it is shown in. */
		english: Recipe;
		version: number;
		/** Newest first. */
		versions: RecipeVersion[];
		images: RecipeImages;
		/** Set when the cover is an uploaded image, not an outside link. */
		cover: RecipeImage | undefined;
		slug: string;
		/** The address after /recipes/, which is only the slug for the newest version. */
		path: string;
		layout: RecipeLayout;
	}

	let { id, recipe, english, version, versions, images, cover, slug, path, layout }: Props =
		$props();

	const t = $derived(messages[page.data.lang]);
	const languages = $derived(['en', ...Object.keys(english.translations ?? {})] as Language[]);
	const closeHref = $derived(`/recipes/${path}${linkQuery()}`);
	const older = $derived(
		version === versions[0].version
			? undefined
			: versions.find((other) => other.version === version)
	);

	const progress = untrack(() => new CookProgress(path, recipe.servings));
	const system = $derived(progress.system);
	const factor = $derived(progress.servings / recipe.servings);
	const changed = $derived(factor !== 1 || system !== UnitSystem.WRITTEN);
	const someStepsStayAsWritten = $derived(
		changed && english.sections.some((section) => hasPlainAmounts(section.steps))
	);

	/** With one section it would only repeat the ingredients. */
	const needsShoppingList = $derived(
		recipe.sections.filter(({ ingredients }) => ingredients.length).length > 1
	);

	const endPhotos = $derived(photosOf(null));

	const layouts = $derived([
		{ value: RecipeLayout.PAGE, label: t.recipe },
		{ value: RecipeLayout.CHART, label: t.chart },
		{ value: RecipeLayout.COOK, label: t.cook }
	]);

	/** Set after cooking, until the owner answers or skips. */
	let finished = $state.raw<CookingNote | null>(null);

	let printsList = $state(false);

	async function printRecipe(withList: boolean) {
		printsList = withList;
		await tick();
		print();
	}

	function newNote(): CookingNote {
		return {
			id: crypto.randomUUID(),
			recipeId: id,
			rating: null,
			text: null,
			servings: progress.servings,
			version,
			cookedAt: new Date().toISOString()
		};
	}

	onMount(() => progress.load(recipe.sections.flatMap(({ steps }) => steps).length));

	/** Keeps the language in the address, so a copied link opens in it too. */
	function linkQuery(view?: RecipeLayout): string {
		const params = new URLSearchParams();
		if (view) params.set('view', view);
		const lang = page.url.searchParams.get('lang');
		if (lang) params.set('lang', lang);
		return params.size ? `?${params}` : '';
	}

	function versionHref(other: number): string {
		return `/recipes/${slug}${other === versions[0].version ? '' : `/versions/${other}`}${linkQuery()}`;
	}

	function photosOf(section: Section | null) {
		return recipe.gallery.filter(({ sectionId }) => sectionId === (section?.id ?? null));
	}

	function noteFor(section: Section, stepIndex: number): string | undefined {
		const step = english.sections.find(({ id }) => id === section.id)?.steps[stepIndex];
		return changed && step && hasPlainAmounts([step]) ? t.amountStays(recipe.servings) : undefined;
	}

	function timerFor(section: Section, stepIndex: number, time: Amount): NewCookTimer {
		// The English step, so it is the same timer in every language.
		const step = english.sections.find(({ id }) => id === section.id)?.steps[stepIndex];
		return {
			id: [path, section.id, step, formatAmount(time)].join('|'),
			name: section.name,
			detail: `${t.amount(time)}, ${recipe.title}`,
			href: `/recipes/${path}${layout === RecipeLayout.COOK ? `?view=${layout}` : ''}`,
			duration: timerMs(time) ?? 0
		};
	}
</script>

{#snippet shopping()}
	<ShoppingList list={shoppingList(recipe, english, factor)} {system} {progress} />
{/snippet}

{#if layout === RecipeLayout.COOK}
	<CookMode
		{recipe}
		{images}
		{factor}
		{system}
		{progress}
		versionLabel={older && t.version(version)}
		{closeHref}
		{photosOf}
		{noteFor}
		onfinish={() => (finished = cookingNotes.loggedIn ? newNote() : null)}
		{timerFor}
	/>
{:else}
	<div class="mx-auto max-w-5xl sm:px-8 sm:pb-20 print:max-w-none print:p-0">
		<div
			class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-3 pt-4 sm:px-6 sm:pt-8 print:hidden"
		>
			<div class="flex w-full items-center gap-1 sm:w-auto">
				<a
					href="/"
					class="grid h-11 place-items-center px-2 underline decoration-margin underline-offset-4 hover:text-ink"
				>
					{t.allRecipes}
				</a>
				<div class="ml-auto flex items-center gap-1 sm:ml-0">
					<LanguageSwitch {languages} />
					<ThemeToggle />
				</div>
			</div>
			<nav class="flex w-full gap-1.5 sm:w-auto" aria-label={t.waysToRead}>
				{#each layouts as { value, label } (value)}
					<a
						href={linkQuery(value)}
						data-sveltekit-reset={value === RecipeLayout.COOK ? undefined : 'false'}
						data-sveltekit-replacestate={value === RecipeLayout.COOK ? undefined : ''}
						aria-current={layout === value ? 'page' : undefined}
						class="grid h-11 flex-1 place-items-center rounded-t-lg bg-shade px-2 hover:text-ink aria-[current]:bg-paper aria-[current]:font-bold aria-[current]:text-ink sm:flex-none sm:px-5"
					>
						{label}
					</a>
				{/each}
			</nav>
		</div>

		<main
			class="bg-paper px-5 pt-8 pb-16 sm:rounded-sm sm:px-12 sm:pt-12 sm:shadow-card print:p-0 print:shadow-none"
		>
			{#if finished}
				<section class="mb-10 border-b-2 border-margin pb-8 print:hidden">
					<h2 class="mb-2 font-display text-xl leading-loose text-ink">{t.howWasIt}</h2>
					<NoteForm note={finished} cancelLabel={t.skip} onclose={() => (finished = null)} />
				</section>
			{/if}
			{#if versions.length > 1}
				<VersionPicker {versions} shown={version} hrefOf={versionHref} />
			{/if}
			{#if older}
				<p class="hidden text-base print:block">
					{t.olderVersion(version)}, {t.date(older.since)}
				</p>
			{/if}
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

			<div
				class="flex flex-wrap items-center justify-between gap-3 py-6 sm:gap-x-8 sm:gap-y-4 print:hidden"
			>
				<RecipeControls bind:servings={progress.servings} bind:system={progress.system} />
				<div class="flex gap-3">
					{#if progress.started}
						<button
							type="button"
							class="grid h-11 w-11 place-items-center rounded-md border border-ink text-ink hover:bg-shade sm:w-auto sm:px-5"
							aria-label={t.startOver}
							onclick={() => progress.startOver()}
						>
							<svg
								viewBox="0 0 24 24"
								class="size-5 sm:hidden"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<path d="M4 4v6h6M4.5 10A8 8 0 1 1 4 14" />
							</svg>
							<span class="hidden sm:inline">{t.startOver}</span>
						</button>
					{/if}
					<PrintButton hasList={needsShoppingList} onprint={printRecipe} />
				</div>
			</div>

			<dl class="max-w-prose space-y-2 text-lg leading-relaxed print:mt-6 print:text-base">
				<div class="hidden print:block">
					<dt class="inline font-bold">{t.makes}</dt>
					<dd class="inline">{t.servings(progress.servings)}</dd>
				</div>
				{#if recipe.time}
					<div>
						<dt class="inline font-bold">{t.takes}</dt>
						<dd class="inline">{recipe.time}</dd>
					</div>
				{/if}
				{#if recipe.equipment.length}
					<div>
						<dt class="inline font-bold">{t.equipment}</dt>
						<dd class="inline">{recipe.equipment.join(', ')}</dd>
					</div>
				{/if}
			</dl>
			{#if needsShoppingList}
				<Expandable label={t.shoppingList} class="mt-6 max-w-prose print:hidden">
					<div class="mt-2">{@render shopping()}</div>
				</Expandable>
			{/if}
			{#if someStepsStayAsWritten && layout === RecipeLayout.CHART}
				<p class="mt-6 max-w-prose rounded-sm bg-shade px-5 py-4 print:hidden">
					{t.someAmountsStay(recipe.servings)}
				</p>
			{/if}

			<div class="mt-12 space-y-16 print:mt-8 print:space-y-8">
				{#each recipe.sections as section, index (section.id)}
					{#if layout === RecipeLayout.CHART}
						<div class="print:hidden">
							<RecipeChart
								{section}
								english={english.sections[index]}
								photos={photosOf(section)}
								{images}
								{factor}
								{system}
							/>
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
							{progress}
							noteFor={(stepIndex) => noteFor(section, stepIndex)}
							ontimer={(stepIndex, time) => timers.start(timerFor(section, stepIndex, time))}
						/>
					</div>
				{/each}
				{#if recipe.notes}
					<section>
						<h2 class="break-after-avoid font-display text-xl leading-loose text-ink">{t.notes}</h2>
						<p class="mt-4 max-w-prose text-lg leading-relaxed whitespace-pre-line print:text-base">
							{recipe.notes}
						</p>
					</section>
				{/if}
				{#if cookingNotes.loggedIn}
					<RecipeNotes recipeId={id} versionCount={versions.length} {newNote} />
				{/if}
				{#if endPhotos.length}
					<section>
						<h2 class="break-after-avoid font-display text-xl leading-loose text-ink">
							{t.photos}
						</h2>
						<PhotoRow photos={endPhotos} {images} class="mt-4" />
					</section>
				{/if}
				{#if recipe.tags.length}
					<section class="print:hidden">
						<h2 class="font-display text-xl leading-loose text-ink">{t.tags}</h2>
						<!-- Tags are only in English. -->
						<ul class="mt-4 flex flex-wrap gap-2" lang="en">
							{#each recipe.tags as tag, index (index)}
								<li>
									<a
										href="/?{new URLSearchParams({ q: tag })}"
										class="grid h-11 place-items-center rounded-md bg-shade px-4 hover:bg-rule"
									>
										{tag}
									</a>
								</li>
							{/each}
						</ul>
					</section>
				{/if}
				{#if printsList && needsShoppingList}
					<section class="hidden break-before-page print:block">
						<h2 class="font-display text-xl leading-loose text-ink">{t.shoppingList}</h2>
						<p class="mt-2 mb-4">{recipe.title}, {t.servings(progress.servings)}</p>
						{@render shopping()}
					</section>
				{/if}
			</div>
		</main>
	</div>
{/if}
