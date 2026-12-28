<script lang="ts">
	import { page } from '$app/state';
	import { readLayout } from '#lib/features/recipe/options.ts';
	import RecipeView from '#lib/features/recipe/recipe-view.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.recipe.title}</title>
	{#if data.recipe.description}
		<meta name="description" content={data.recipe.description} />
	{/if}
</svelte:head>

{#key params.slug}
	<RecipeView
		recipe={data.recipe}
		images={data.images}
		cover={data.cover}
		slug={params.slug}
		layout={readLayout(page.url.searchParams)}
	/>
{/key}
