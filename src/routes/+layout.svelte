<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import bodyFont from '#lib/assets/fonts/literata-latin-400-normal.woff2';
	import titleFont from '#lib/assets/fonts/playwrite-hr-latin-400-normal.woff2';
	import { timers } from '#lib/features/recipe/cook-timers.svelte.ts';
	import { readLayout, RecipeLayout } from '#lib/features/recipe/options.ts';
	import TimerBar from '#lib/features/recipe/timer-bar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const cooking = $derived(readLayout(page.url.searchParams) === RecipeLayout.COOK);

	$effect(() => {
		document.documentElement.lang = page.data.lang;
	});

	$effect(() => timers.load());

	$effect(() => {
		if (!timers.list.length) return;
		const interval = setInterval(() => timers.tick(), 250);
		return () => clearInterval(interval);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{#each [titleFont, bodyFont] as font (font)}
		<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
	{/each}
</svelte:head>

<svelte:window onstorage={(event) => timers.onstorage(event)} onclick={() => timers.allowSound()} />

{@render children()}
{#if !cooking}
	<div class="sticky bottom-0 px-3 pb-3 print:hidden"><TimerBar /></div>
{/if}
