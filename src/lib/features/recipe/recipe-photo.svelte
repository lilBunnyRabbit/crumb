<script lang="ts">
	interface Props {
		src: string | null;
		class?: string;
	}

	let { src, class: className }: Props = $props();
	let failedSrc = $state<string | null>(null);

	// A server-rendered image can fail before hydration, when no error event is left to hear.
	function checkLoaded(image: HTMLImageElement) {
		if (image.complete && !image.naturalWidth) failedSrc = src;
	}
</script>

{#if src && src !== failedSrc}
	<img
		{src}
		alt=""
		referrerpolicy="no-referrer"
		class={['object-cover', className]}
		onerror={() => (failedSrc = src)}
		{@attach checkLoaded}
	/>
{/if}
