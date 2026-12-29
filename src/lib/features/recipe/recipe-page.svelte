<script lang="ts">
	import { page } from '$app/state';
	import type { RecipePageData } from '#lib/server/recipe-page.ts';
	import { translateRecipe } from '#lib/translations.ts';
	import { readLayout } from './options.ts';
	import RecipeView from './recipe-view.svelte';

	interface Props {
		data: RecipePageData;
	}

	let { data }: Props = $props();
	const recipe = $derived(translateRecipe(data.recipe, data.lang));
	const older = $derived(data.version !== data.versions[0].version);
	const path = $derived(older ? `${data.slug}/versions/${data.version}` : data.slug);
</script>

<svelte:head>
	<title>{recipe.title}</title>
	{#if recipe.description}
		<meta name="description" content={recipe.description} />
	{/if}
	{#if older}
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

{#key path}
	<RecipeView
		{recipe}
		id={data.id}
		english={data.recipe}
		version={data.version}
		versions={data.versions}
		images={data.images}
		cover={data.cover}
		slug={data.slug}
		{path}
		layout={readLayout(page.url.searchParams)}
	/>
{/key}
