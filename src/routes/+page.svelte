<script lang="ts">
	import RecipeCard from '#lib/features/recipe/recipe-card.svelte';
	import ThemeToggle from '#lib/features/theme/theme-toggle.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Crumb cookbook</title>
</svelte:head>

<header class="mx-auto max-w-6xl px-5 pt-14 sm:px-8 sm:pt-20">
	<div class="flex items-center justify-between gap-4">
		<h1 class="font-display text-4xl leading-relaxed text-ink sm:text-5xl sm:leading-relaxed">
			Crumb
		</h1>
		<ThemeToggle />
	</div>
	<form
		role="search"
		class="mt-4 max-w-md"
		data-sveltekit-reset="false"
		data-sveltekit-replacestate
	>
		<input
			type="search"
			name="q"
			value={data.query}
			maxlength="40"
			aria-label="Search recipes"
			placeholder="Search by name or tag"
			class="w-full rounded-sm border-b-2 border-margin bg-paper px-4 py-3 text-lg placeholder:text-text placeholder:opacity-75"
			oninput={(event) => event.currentTarget.form?.requestSubmit()}
		/>
	</form>
</header>

<main class="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
	{#if data.recipes.length}
		<ul class="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.recipes as recipe (recipe.id)}
				<li><RecipeCard {recipe} /></li>
			{/each}
		</ul>
	{:else if data.query.trim()}
		<p class="text-lg">No recipes match “{data.query}”.</p>
	{:else}
		<p class="text-lg">No recipes yet. Ask ChatGPT to save one with Cookbook.</p>
	{/if}
</main>
