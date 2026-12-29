<script lang="ts">
	import { page } from '$app/state';
	import type { Amount, UnitSystem } from '#lib/amounts.ts';
	import { messages } from '#lib/messages.ts';
	import type { GalleryPhoto, Recipe, RecipeImages, Section } from '#lib/recipe.ts';
	import { parseStep, stepPhotos, timerMs } from '#lib/steps.ts';
	import type { CookProgress } from './cook-progress.svelte.ts';
	import { timers, type NewCookTimer } from './cook-timers.svelte.ts';
	import ThemeToggle from '#lib/features/theme/theme-toggle.svelte';
	import Expandable from './expandable.svelte';
	import IngredientList from './ingredient-list.svelte';
	import PhotoRow from './photo-row.svelte';
	import StepText from './step-text.svelte';
	import TimerBar from './timer-bar.svelte';

	interface Props {
		recipe: Recipe;
		images: RecipeImages;
		factor: number;
		system: UnitSystem;
		progress: CookProgress;
		/** Set for an older version, so it is not mistaken for the newest while cooking. */
		versionLabel: string | undefined;
		closeHref: string;
		photosOf: (section: Section) => GalleryPhoto[];
		noteFor: (section: Section, stepIndex: number) => string | undefined;
		onfinish: () => void;
		timerFor: (section: Section, stepIndex: number, time: Amount) => NewCookTimer;
	}

	let {
		recipe,
		images,
		factor,
		system,
		progress,
		versionLabel,
		closeHref,
		photosOf,
		noteFor,
		onfinish,
		timerFor
	}: Props = $props();

	const t = $derived(messages[page.data.lang]);
	const index = $derived(progress.step);
	const steps = $derived(
		recipe.sections.flatMap((section) =>
			section.steps.map((step, stepIndex) => ({ step, stepIndex, section }))
		)
	);
	const current = $derived(steps[index]);
	const note = $derived(current && noteFor(current.section, current.stepIndex));
	const sectionPhotos = $derived(current ? photosOf(current.section) : []);
	const stepTimers = $derived(
		parseStep(current?.step ?? '').flatMap((part) =>
			part.kind === 'time' && part.amount && timerMs(part.amount)
				? [{ time: part.amount, timer: timerFor(current.section, current.stepIndex, part.amount) }]
				: []
		)
	);

	function go(delta: number) {
		progress.step = Math.max(0, Math.min(steps.length - 1, index + delta));
		scrollTo(0, 0);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowRight') go(1);
		if (event.key === 'ArrowLeft') go(-1);
	}

	$effect(() => {
		let lock: WakeLockSentinel | undefined;
		let open = true;
		// The browser drops the lock whenever the tab is hidden, so take it again on return.
		const keepAwake = async () => {
			if (document.visibilityState !== 'visible') return;
			const next = await navigator.wakeLock?.request('screen').catch(() => undefined);
			if (open) lock = next;
			else void next?.release();
		};
		document.addEventListener('visibilitychange', keepAwake);
		void keepAwake();
		return () => {
			open = false;
			document.removeEventListener('visibilitychange', keepAwake);
			void lock?.release();
		};
	});

	const turn =
		'min-h-14 flex-1 rounded-md text-lg font-bold disabled:opacity-40 disabled:cursor-default';
</script>

<svelte:window {onkeydown} />

<div class="flex min-h-dvh flex-col bg-paper">
	<header class="border-b-2 border-margin px-5 py-3 sm:px-8">
		<div class="mx-auto flex max-w-4xl items-center gap-4">
			<p class="min-w-0 flex-1 leading-snug sm:flex sm:gap-2">
				<strong class="block shrink-0 text-ink">{t.stepOf(index + 1, steps.length)}</strong>
				<span class="block truncate">
					{[versionLabel, current?.section.name].filter(Boolean).join(', ')}
				</span>
			</p>
			<ThemeToggle />
			<a
				href={closeHref}
				data-sveltekit-replacestate
				class="grid h-11 place-items-center rounded-md bg-shade px-5 font-bold hover:bg-rule"
			>
				{t.close}
			</a>
		</div>
	</header>

	<main class="mx-auto w-full max-w-4xl flex-1 px-5 py-8 sm:px-8 sm:py-14">
		<h1 class="sr-only">{t.cookHeading(recipe.title)}</h1>
		{#if current}
			<p
				class="text-2xl leading-relaxed whitespace-pre-line sm:text-4xl sm:leading-relaxed"
				aria-live="polite"
			>
				<StepText step={current.step} {factor} {system} />
			</p>
			{#if note}
				<p class="mt-5 rounded-sm bg-shade px-5 py-4 text-lg">{note}</p>
			{/if}
			{#if stepTimers.length}
				<div class="mt-8 flex flex-wrap gap-3">
					{#each stepTimers as { time, timer }, index (index)}
						<button
							type="button"
							class="min-h-14 rounded-md border-2 border-ink px-6 text-lg font-bold text-ink enabled:hover:bg-shade disabled:opacity-60"
							disabled={timers.isActive(timer.id)}
							onclick={() => timers.start(timer)}
						>
							{timers.isActive(timer.id) ? t.timerRunning : t.startTimer}: {t.amount(time)}
						</button>
					{/each}
				</div>
			{/if}
			<PhotoRow photos={stepPhotos(current.step)} {images} maxHeight={24} class="mt-8" />
			{#if current.section.ingredients.length}
				<Expandable label={t.ingredientsFor(current.section.name)} class="mt-10 sm:mt-12">
					{#key current.section.id}
						<div class="mt-3 text-lg">
							<IngredientList
								ingredients={current.section.ingredients}
								{factor}
								{system}
								{progress}
							/>
						</div>
					{/key}
				</Expandable>
			{/if}
			{#if sectionPhotos.length}
				<Expandable label={t.photosOf(current.section.name)} class="mt-4">
					<PhotoRow photos={sectionPhotos} {images} class="mt-3" />
				</Expandable>
			{/if}
		{:else}
			<p class="text-2xl">{t.noSteps}</p>
		{/if}
	</main>

	<footer data-cook-controls class="sticky bottom-0 space-y-3 bg-paper px-5 pt-3 pb-5">
		<TimerBar />
		<div class="mx-auto flex max-w-4xl gap-3">
			<button
				type="button"
				class="{turn} bg-shade enabled:hover:bg-rule"
				disabled={index === 0}
				onclick={() => go(-1)}
			>
				{t.back}
			</button>
			{#if index < steps.length - 1}
				<button
					type="button"
					class="{turn} bg-ink text-paper hover:opacity-90"
					onclick={() => go(1)}
				>
					{t.nextStep}
				</button>
			{:else}
				<a
					href={closeHref}
					data-sveltekit-replacestate
					class="{turn} grid place-items-center bg-ink text-paper hover:opacity-90"
					onclick={onfinish}
				>
					{t.finish}
				</a>
			{/if}
		</div>
	</footer>
</div>
