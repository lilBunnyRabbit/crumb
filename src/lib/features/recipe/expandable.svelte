<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		class?: string;
		children: Snippet;
	}

	let { label, class: className, children }: Props = $props();
</script>

<details class={['group/expandable', className]}>
	<summary
		class="flex cursor-pointer list-none items-start gap-2 rounded-lg py-2 text-lg font-bold text-ink [&::-webkit-details-marker]:hidden"
	>
		<svg
			viewBox="0 0 24 24"
			class="mt-1 size-5 shrink-0 group-open/expandable:rotate-90"
			fill="none"
			stroke="currentColor"
			stroke-width="2.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d="m9 6 6 6-6 6" />
		</svg>
		{label}
	</summary>
	{@render children()}
</details>
