<script lang="ts">
	interface Props {
		filled: boolean;
		class?: string;
	}

	let { filled, class: className = 'size-5' }: Props = $props();
</script>

<svg
	viewBox="0 0 24 24"
	class={className}
	fill={filled ? 'currentColor' : 'none'}
	stroke="currentColor"
	stroke-width="1.75"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z" />
</svg>
