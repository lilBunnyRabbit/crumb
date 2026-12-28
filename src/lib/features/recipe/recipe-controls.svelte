<script lang="ts">
	import { page } from '$app/state';
	import { UnitSystem } from '#lib/amounts.ts';
	import { messages } from '#lib/messages.ts';
	import { MAX_SERVINGS } from './options.ts';

	interface Props {
		servings: number;
		system: UnitSystem;
	}

	let { servings = $bindable(), system = $bindable() }: Props = $props();
	const t = $derived(messages[page.data.lang]);

	const stepButton =
		'grid size-11 place-items-center rounded-md bg-shade text-ink hover:bg-rule disabled:opacity-40';
</script>

<div class="contents sm:flex sm:flex-wrap sm:items-center sm:gap-6">
	<div
		class="flex w-full items-center justify-between gap-1 rounded-md bg-shade sm:w-auto sm:bg-transparent"
		role="group"
		aria-label={t.servingsLabel}
	>
		<button
			type="button"
			class={stepButton}
			aria-label={t.fewerServings}
			disabled={servings <= 1}
			onclick={() => servings--}
		>
			<svg
				viewBox="0 0 24 24"
				class="size-5"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M6 12h12" />
			</svg>
		</button>
		<output class="min-w-25 text-center tabular-nums">
			{t.servings(servings)}
		</output>
		<button
			type="button"
			class={stepButton}
			aria-label={t.moreServings}
			disabled={servings >= MAX_SERVINGS}
			onclick={() => servings++}
		>
			<svg
				viewBox="0 0 24 24"
				class="size-5"
				fill="none"
				stroke="currentColor"
				stroke-width="2.5"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<path d="M6 12h12M12 6v12" />
			</svg>
		</button>
	</div>
	<div class="relative flex-1 sm:flex-none">
		<select
			aria-label={t.units}
			class="h-11 w-full cursor-pointer appearance-none rounded-md bg-shade pr-11 pl-4 hover:bg-rule"
			bind:value={system}
		>
			<option value={UnitSystem.WRITTEN}>{t.originalUnits}</option>
			<option value={UnitSystem.METRIC}>{t.metric}</option>
			<option value={UnitSystem.IMPERIAL}>{t.imperial}</option>
		</select>
		<svg
			viewBox="0 0 24 24"
			class="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink"
			fill="none"
			stroke="currentColor"
			stroke-width="2.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="m6 9 6 6 6-6" />
		</svg>
	</div>
</div>
