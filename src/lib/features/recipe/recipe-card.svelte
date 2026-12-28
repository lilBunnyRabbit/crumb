<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import type { RecipeSummary } from '#lib/recipe.ts';
	import RecipePhoto from './recipe-photo.svelte';

	interface Props {
		recipe: RecipeSummary;
	}

	let { recipe }: Props = $props();
	const t = $derived(messages[page.data.lang]);
</script>

<a
	href="/recipes/{recipe.slug}"
	class="group flex h-full min-h-60 flex-col rounded-sm bg-paper pb-6 shadow-card"
>
	<RecipePhoto src={recipe.imageUrl} class="aspect-3/2 w-full rounded-t-sm" />
	<h2
		class="border-b-2 border-margin px-6 pt-5 pb-3 font-display text-lg leading-loose text-balance text-ink decoration-1 underline-offset-8 group-hover:underline"
	>
		{recipe.title}
	</h2>
	<div class="flex-1 ruled px-6 leading-8">
		{#if recipe.match}
			<p class="font-bold">{t.ingredientsFound(recipe.match)}</p>
		{/if}
		{#if recipe.description}
			<p class="line-clamp-4">{recipe.description}</p>
		{/if}
	</div>
</a>
