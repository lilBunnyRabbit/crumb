<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
	<header class="py-6">
		<a href="/" class="-mx-2 inline-block rounded-md px-2 py-1 font-semibold hover:text-heading">
			Crumb
		</a>
	</header>
	{@render children()}
</div>
