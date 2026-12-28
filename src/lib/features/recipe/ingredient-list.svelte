<script lang="ts">
	import { page } from '$app/state';
	import type { UnitSystem } from '#lib/amounts.ts';
	import { messages } from '#lib/messages.ts';
	import type { Ingredient } from '#lib/recipe.ts';
	import { ingredientAmount } from './ingredient-amount.ts';

	interface Props {
		ingredients: Ingredient[];
		factor: number;
		system: UnitSystem;
	}

	let { ingredients, factor, system }: Props = $props();
	const t = $derived(messages[page.data.lang]);
</script>

<ul>
	{#each ingredients as ingredient (ingredient.id)}
		<li class="break-inside-avoid border-b border-rule">
			<label
				class="flex cursor-pointer gap-3 py-2.5 leading-normal has-checked:line-through has-checked:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-ink print:py-2"
			>
				<input
					type="checkbox"
					class="mt-0.5 size-5 shrink-0 cursor-pointer accent-ink outline-none print:hidden"
				/>
				<span class="min-w-0">
					<strong class="text-ink">{ingredientAmount(ingredient, factor, system, t.amount)}</strong>
					{ingredient.name}
					{#if ingredient.note}
						<span class="block text-sm opacity-80">{ingredient.note}</span>
					{/if}
				</span>
			</label>
		</li>
	{/each}
</ul>
