<script lang="ts">
	import type { RecipeSummary } from '#lib/recipe.ts';
	import RecipePhoto from './recipe-photo.svelte';

	interface Props {
		recipe: RecipeSummary;
	}

	let { recipe }: Props = $props();
</script>

<a
	href="/recipes/{recipe.slug}"
	class="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface hover:border-foreground"
>
	<RecipePhoto src={recipe.imageUrl} class="aspect-3/2 w-full" />
	<div class="flex grow flex-col gap-3 p-6">
		<h2 class="text-xl font-semibold text-balance text-heading">{recipe.title}</h2>
		{#if recipe.description}
			<p class="line-clamp-2 leading-relaxed">{recipe.description}</p>
		{/if}
		<p class="mt-auto pt-2 text-sm">
			Serves {recipe.servings}{recipe.time ? `, ${recipe.time}` : ''}
		</p>
	</div>
</a>
