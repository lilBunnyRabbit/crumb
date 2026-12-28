<script lang="ts">
	import RecipeView from '#lib/features/recipe/recipe-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.recipe.title}</title>
	{#if data.recipe.description}
		<meta name="description" content={data.recipe.description} />
	{/if}
</svelte:head>

<main>
	<RecipeView recipe={data.recipe} />
</main>
