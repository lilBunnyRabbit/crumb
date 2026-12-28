<script lang="ts">
	import { UnitSystem } from '#lib/amounts.ts';

	interface Props {
		servings: number;
		system: UnitSystem;
	}

	let { servings = $bindable(), system = $bindable() }: Props = $props();

	const units = [
		{ value: UnitSystem.WRITTEN, label: 'As written' },
		{ value: UnitSystem.METRIC, label: 'Metric' },
		{ value: UnitSystem.IMPERIAL, label: 'Imperial' }
	];
	const stepButton =
		'grid size-11 place-items-center rounded-lg bg-raised text-xl hover:text-heading disabled:opacity-40';
</script>

<div class="flex flex-wrap items-center gap-x-8 gap-y-4">
	<div class="flex items-center gap-3" role="group" aria-label="Servings">
		<button
			type="button"
			class={stepButton}
			aria-label="Fewer servings"
			disabled={servings <= 1}
			onclick={() => servings--}
		>
			−
		</button>
		<output class="min-w-24 text-center tabular-nums">
			{servings}
			{servings === 1 ? 'serving' : 'servings'}
		</output>
		<button
			type="button"
			class={stepButton}
			aria-label="More servings"
			disabled={servings >= 999}
			onclick={() => servings++}
		>
			+
		</button>
	</div>
	<fieldset class="flex rounded-lg border border-line bg-surface p-1">
		<legend class="sr-only">Units</legend>
		{#each units as { value, label } (value)}
			<label
				class="cursor-pointer rounded-md px-3 py-2 text-sm has-checked:bg-raised has-checked:font-medium has-checked:text-heading has-focus-visible:outline-2"
			>
				<input type="radio" class="sr-only" name="units" {value} bind:group={system} />
				{label}
			</label>
		{/each}
	</fieldset>
</div>
