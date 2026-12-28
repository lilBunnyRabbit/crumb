<script lang="ts">
	import RecipeCard from '#lib/features/recipe/recipe-card.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Crumb recipes</title>
</svelte:head>

<main>
	<h1 class="mt-6 text-4xl font-semibold text-heading">Recipes</h1>
	<form role="search" class="mt-8" data-sveltekit-reset="false" data-sveltekit-replacestate>
		<input
			type="search"
			name="q"
			value={data.query}
			maxlength="40"
			aria-label="Search recipes"
			placeholder="Search by name or tag"
			class="w-full rounded-xl border border-line bg-surface px-5 py-3.5 placeholder:text-foreground placeholder:opacity-75"
			oninput={(event) => event.currentTarget.form?.requestSubmit()}
		/>
	</form>
	{#if data.recipes.length}
		<ul class="mt-10 grid gap-5 sm:grid-cols-2">
			{#each data.recipes as recipe (recipe.id)}
				<li><RecipeCard {recipe} /></li>
			{/each}
		</ul>
	{:else if data.query.trim()}
		<p class="mt-10">No recipes match “{data.query}”.</p>
	{:else}
		<p class="mt-10">No recipes yet.</p>
	{/if}
</main>
