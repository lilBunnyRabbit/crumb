<script lang="ts">
	import { UnitSystem } from '#lib/amounts.ts';
	import type { Recipe } from '#lib/recipe.ts';
	import RecipeControls from './recipe-controls.svelte';
	import RecipePhoto from './recipe-photo.svelte';
	import RecipeSection from './recipe-section.svelte';

	interface Props {
		recipe: Recipe;
	}

	let { recipe }: Props = $props();

	let servings = $derived(recipe.servings);
	let system = $state<UnitSystem>(UnitSystem.WRITTEN);
	const factor = $derived(servings / recipe.servings);
</script>

<article>
	<RecipePhoto src={recipe.imageUrl} class="mb-10 aspect-video max-h-112 w-full rounded-2xl" />
	<header class="max-w-prose space-y-5 pt-2">
		<h1 class="text-4xl font-semibold text-balance text-heading sm:text-5xl">{recipe.title}</h1>
		{#if recipe.description}
			<p class="text-lg leading-relaxed">{recipe.description}</p>
		{/if}
		{#if recipe.time}
			<p>Takes <span class="font-medium text-time">{recipe.time}</span></p>
		{/if}
		{#if recipe.equipment.length}
			<p class="leading-relaxed">
				You’ll need <span class="font-medium text-tool">{recipe.equipment.join(', ')}</span>
			</p>
		{/if}
		{#if recipe.tags.length}
			<ul class="flex flex-wrap gap-2">
				{#each recipe.tags as tag (tag)}
					<li class="rounded-md bg-surface px-2.5 py-1 text-sm">{tag}</li>
				{/each}
			</ul>
		{/if}
	</header>

	<div class="mt-10 mb-12">
		<RecipeControls bind:servings bind:system />
	</div>

	<div class="space-y-14">
		{#each recipe.sections as section (section.id)}
			<RecipeSection {section} servings={recipe.servings} {factor} {system} />
		{/each}
		{#if recipe.notes}
			<section class="border-t border-line pt-10">
				<h2 class="text-2xl font-semibold text-heading">Notes</h2>
				<p class="mt-5 max-w-prose leading-relaxed whitespace-pre-line">{recipe.notes}</p>
			</section>
		{/if}
	</div>
</article>
