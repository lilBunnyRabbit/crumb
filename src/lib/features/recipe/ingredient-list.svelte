<script lang="ts">
	import type { UnitSystem } from '#lib/amounts.ts';
	import type { Ingredient } from '#lib/recipe.ts';
	import { ingredientAmount } from './ingredient-amount.ts';

	interface Props {
		ingredients: Ingredient[];
		factor: number;
		system: UnitSystem;
	}

	let { ingredients, factor, system }: Props = $props();
</script>

<ul>
	{#each ingredients as ingredient (ingredient.id)}
		<li class="break-inside-avoid border-b border-rule">
			<label
				class="flex cursor-pointer gap-3 py-2 leading-normal has-checked:line-through has-checked:opacity-60 has-focus-visible:outline-3 has-focus-visible:outline-ink"
			>
				<input
					type="checkbox"
					class="mt-1 size-4 shrink-0 cursor-pointer accent-ink outline-none print:hidden"
				/>
				<span class="min-w-0">
					<strong class="text-ink">{ingredientAmount(ingredient, factor, system)}</strong>
					{ingredient.name}
					{#if ingredient.note}
						<span class="block text-sm opacity-80">{ingredient.note}</span>
					{/if}
				</span>
			</label>
		</li>
	{/each}
</ul>
