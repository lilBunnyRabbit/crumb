<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import type { Snippet } from 'svelte';

	interface Props {
		/** The button. */
		trigger: Snippet;
		/** For a button that shows only an icon. */
		label?: string;
		open?: boolean;
		triggerClass: ClassValue;
		panelClass: ClassValue;
		children: Snippet;
	}

	let {
		trigger,
		label,
		open = $bindable(false),
		triggerClass,
		panelClass,
		children
	}: Props = $props();
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape') open = false;
	}}
/>

<!-- While it is open, the summary covers the page behind the panel, so a click anywhere closes it. -->
<details bind:open class="group/dropdown relative print:hidden">
	<summary
		aria-label={label}
		class={[
			'cursor-pointer list-none group-open/dropdown:before:fixed group-open/dropdown:before:inset-0 group-open/dropdown:before:z-10 [&::-webkit-details-marker]:hidden',
			triggerClass
		]}
	>
		{@render trigger()}
	</summary>
	<div
		class={[
			'absolute top-full z-20 mt-2 max-h-[60dvh] overflow-y-auto rounded-md border border-rule bg-paper p-2 text-text shadow-card',
			panelClass
		]}
	>
		{@render children()}
	</div>
</details>
