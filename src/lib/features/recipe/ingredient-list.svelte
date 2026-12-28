<script lang="ts">
	import { page } from '$app/state';
	import type { UnitSystem } from '#lib/amounts.ts';
	import { messages } from '#lib/messages.ts';
	import type { Ingredient } from '#lib/recipe.ts';
	import type { CookProgress } from './cook-progress.svelte.ts';
	import { ingredientAmount } from './ingredient-amount.ts';

	interface Props {
		ingredients: Ingredient[];
		factor: number;
		system: UnitSystem;
		progress: CookProgress;
	}

	let { ingredients, factor, system, progress }: Props = $props();
	const t = $derived(messages[page.data.lang]);
</script>

<ul
	class="grid grid-cols-[auto_fit-content(9rem)_1fr] content-start gap-x-3 print:grid-cols-[fit-content(9rem)_1fr]"
>
	{#each ingredients as ingredient (ingredient.id)}
		<li class="col-span-full grid break-inside-avoid grid-cols-subgrid border-b border-rule">
			<label
				class="group col-span-full grid cursor-pointer grid-cols-subgrid py-2.5 leading-normal has-focus-visible:outline-3 has-focus-visible:outline-ink print:py-2"
			>
				<input
					type="checkbox"
					checked={progress.isTicked(ingredient.id)}
					onchange={() => progress.toggleTick(ingredient.id)}
					class="mt-0.5 size-5 shrink-0 cursor-pointer accent-ink outline-none print:hidden"
				/>
				<strong class="text-ink">{ingredientAmount(ingredient, factor, system, t.amount)}</strong>
				<span class="min-w-0">
					<span class="group-has-checked:line-through">{ingredient.name}</span>
					{#if ingredient.note}
						<span class="block text-sm opacity-80">{ingredient.note}</span>
					{/if}
				</span>
			</label>
		</li>
	{/each}
</ul>
