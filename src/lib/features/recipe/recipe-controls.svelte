<script lang="ts">
	import { UnitSystem } from '#lib/amounts.ts';
	import { MAX_SERVINGS } from './options.ts';

	interface Props {
		servings: number;
		system: UnitSystem;
	}

	let { servings = $bindable(), system = $bindable() }: Props = $props();

	const stepButton =
		'grid size-11 place-items-center rounded-md bg-shade text-ink hover:bg-rule disabled:opacity-40';
</script>

<div class="flex flex-wrap items-center gap-3 sm:gap-6">
	<div class="flex items-center gap-1" role="group" aria-label="Servings">
		<button
			type="button"
			class={stepButton}
			aria-label="Fewer servings"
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
			{servings}
			{servings === 1 ? 'serving' : 'servings'}
		</output>
		<button
			type="button"
			class={stepButton}
			aria-label="More servings"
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
	<div class="relative">
		<select
			aria-label="Units"
			class="h-11 cursor-pointer appearance-none rounded-md bg-shade pr-11 pl-4 hover:bg-rule"
			bind:value={system}
		>
			<option value={UnitSystem.WRITTEN}>Original units</option>
			<option value={UnitSystem.METRIC}>Metric</option>
			<option value={UnitSystem.IMPERIAL}>Imperial</option>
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
