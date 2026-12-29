<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import bodyFont from '#lib/assets/fonts/literata-latin-400-normal.woff2';
	import titleFont from '#lib/assets/fonts/playwrite-hr-latin-400-normal.woff2';
	import { cookingNotes } from '#lib/features/notes/cooking-notes.svelte.ts';
	import { timers } from '#lib/features/recipe/cook-timers.svelte.ts';
	import { readLayout, RecipeLayout } from '#lib/features/recipe/options.ts';
	import TimerBar from '#lib/features/recipe/timer-bar.svelte';
	import SiteUpdate from '#lib/features/update/site-update.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const cooking = $derived(readLayout(page.url.searchParams) === RecipeLayout.COOK);

	$effect(() => {
		document.documentElement.lang = page.data.lang;
	});

	onMount(() => {
		timers.load();
		cookingNotes.load();
	});

	$effect(() => {
		if (!timers.list.length) return;
		const interval = setInterval(() => timers.tick(), 250);
		return () => clearInterval(interval);
	});
</script>

<svelte:head>
	{#each [titleFont, bodyFont] as font (font)}
		<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
	{/each}
</svelte:head>

<svelte:window
	onstorage={(event) => {
		timers.onstorage(event);
		cookingNotes.onstorage(event);
	}}
	ononline={() => void cookingNotes.sync()}
	onclick={() => timers.allowSound()}
/>

<SiteUpdate busy={cooking || timers.list.length > 0} />
{@render children()}
{#if !cooking}
	<div class="sticky bottom-0 px-3 pb-3 print:hidden"><TimerBar /></div>
{/if}
