<script lang="ts">
	import { page } from '$app/state';
	import type { UnitSystem } from '#lib/amounts.ts';
	import { messages } from '#lib/messages.ts';
	import type { Ingredient } from '#lib/recipe.ts';
	import CheckList from './check-list.svelte';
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
	const items = $derived(
		ingredients.map((ingredient) => ({
			...ingredient,
			amount: ingredientAmount(ingredient, factor, system, t.amount)
		}))
	);
</script>

<CheckList {items} {progress} />
