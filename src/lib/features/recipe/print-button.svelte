<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import Dropdown from './dropdown.svelte';

	interface Props {
		/** Whether there is a shopping list to choose. */
		hasList: boolean;
		onprint: (withList: boolean) => void;
	}

	let { hasList, onprint }: Props = $props();
	const t = $derived(messages[page.data.lang]);

	let open = $state(false);

	const button =
		'grid h-11 w-11 place-items-center rounded-md border border-ink text-ink hover:bg-shade sm:w-auto sm:px-5';

	function choose(withList: boolean) {
		open = false;
		onprint(withList);
	}
</script>

{#snippet face()}
	<svg
		viewBox="0 0 24 24"
		class="size-5 sm:hidden"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path d="M7 9V3h10v6M7 18H4v-9h16v9h-3M7 14h10v7H7z" />
	</svg>
	<span class="hidden sm:inline">{t.print}</span>
{/snippet}

{#if hasList}
	<Dropdown
		bind:open
		trigger={face}
		label={t.print}
		triggerClass={button}
		panelClass="right-0 w-72 max-w-[calc(100vw-2.5rem)]"
	>
		{#each [{ label: t.printRecipe, withList: false }, { label: t.printWithList, withList: true }] as { label, withList } (withList)}
			<button
				type="button"
				class="block min-h-11 w-full rounded-sm px-4 py-2 text-left hover:bg-shade"
				onclick={() => choose(withList)}
			>
				{label}
			</button>
		{/each}
	</Dropdown>
{:else}
	<button type="button" class={button} aria-label={t.print} onclick={() => onprint(false)}>
		{@render face()}
	</button>
{/if}
