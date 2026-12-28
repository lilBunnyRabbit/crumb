<script lang="ts">
	import { page } from '$app/state';
	import { readLayout } from '#lib/features/recipe/options.ts';
	import RecipeView from '#lib/features/recipe/recipe-view.svelte';
	import { translateRecipe } from '#lib/translations.ts';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
	const recipe = $derived(translateRecipe(data.recipe, data.lang));
</script>

<svelte:head>
	<title>{recipe.title}</title>
	{#if recipe.description}
		<meta name="description" content={recipe.description} />
	{/if}
</svelte:head>

{#key params.slug}
	<RecipeView
		{recipe}
		id={data.id}
		english={data.recipe}
		images={data.images}
		cover={data.cover}
		slug={params.slug}
		layout={readLayout(page.url.searchParams)}
	/>
{/key}
