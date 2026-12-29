<script lang="ts">
	import RecipePage from '#lib/features/recipe/recipe-page.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<RecipePage {data} />
