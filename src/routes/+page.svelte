<script lang="ts">
	import { page } from '$app/state';
	import LanguageSwitch from '#lib/features/language/language-switch.svelte';
	import { cookingNotes } from '#lib/features/notes/cooking-notes.svelte.ts';
	import RecipeCard from '#lib/features/recipe/recipe-card.svelte';
	import ThemeToggle from '#lib/features/theme/theme-toggle.svelte';
	import { LANGUAGES } from '#lib/language.ts';
	import { messages } from '#lib/messages.ts';
	import { searchTerms } from '#lib/search-terms.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(messages[data.lang]);
	const query = $derived(page.url.searchParams.get('q') ?? '');
	/** The service worker answers a search without a connection with the saved list of all recipes. */
	const offline = $derived(query !== data.query);
	const recipes = $derived(
		offline ? data.recipes.filter(({ title }) => isNamed(title)) : data.recipes
	);

	function isNamed(title: string): boolean {
		const terms = searchTerms(query);
		const name = title.toLocaleLowerCase();
		return !terms.length || terms.some((term) => name.includes(term.toLocaleLowerCase()));
	}
</script>

<svelte:head>
	<title>{t.cookbookTitle}</title>
</svelte:head>

<header class="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-20">
	<div class="flex flex-wrap items-center justify-between gap-x-2">
		<h1 class="font-display text-4xl leading-relaxed text-ink sm:text-5xl sm:leading-relaxed">
			Crumb
		</h1>
		<div class="flex items-center gap-1">
			<LanguageSwitch languages={LANGUAGES} />
			<ThemeToggle />
		</div>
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
			value={query}
			maxlength="120"
			aria-describedby="search-help"
			aria-label={t.searchRecipes}
			placeholder={t.searchHint}
			class="w-full rounded-sm border-b-2 border-margin bg-paper px-4 py-3 text-lg placeholder:text-text placeholder:opacity-75"
			oninput={(event) => event.currentTarget.form?.requestSubmit()}
		/>
		<p id="search-help" class="mt-2">{t.searchHelp}</p>
	</form>
</header>

<main class="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-14">
	{#if offline}
		<p class="mb-8 text-lg" role="status">{t.searchingNamesOnly}</p>
	{/if}
	{#if recipes.length}
		<ul class="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
			{#each recipes as recipe (recipe.id)}
				<li><RecipeCard {recipe} /></li>
			{/each}
		</ul>
	{:else if query.trim()}
		<p class="text-lg">{t.noMatches(query)}</p>
	{:else}
		<p class="text-lg">{t.noRecipes}</p>
	{/if}
</main>

<footer class="mx-auto max-w-6xl px-3 pb-6 sm:px-6">
	<a
		href="/login"
		class="inline-grid h-11 place-items-center px-2 underline decoration-margin underline-offset-4 hover:text-ink"
	>
		{cookingNotes.loggedIn && !cookingNotes.expired ? t.logOut : t.logIn}
	</a>
</footer>
