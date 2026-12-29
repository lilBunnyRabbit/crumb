<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { updated } from '$app/state';

	interface Props {
		/** Something is going on that a reload would interrupt. */
		busy: boolean;
	}

	let { busy }: Props = $props();

	const STORAGE_KEY = 'crumb:reloaded-at';
	const RETRY_AFTER = 5 * 60_000;

	function reload() {
		if (busy || document.hidden) return;
		if (document.querySelector('textarea, input[type="password"], input:focus')) return;
		// While a release rolls out, a reload can still get the old site. This keeps it from looping.
		if (Date.now() - Number(sessionStorage.getItem(STORAGE_KEY)) < RETRY_AFTER) return;
		sessionStorage.setItem(STORAGE_KEY, String(Date.now()));
		location.reload();
	}

	$effect(() => {
		if (updated.current && !busy) reload();
	});

	// Within a recipe the page stays, with what is being written in it.
	beforeNavigate(({ from, to, willUnload }) => {
		if (!updated.current || willUnload || !to || to.url.pathname === from?.url.pathname) return;
		location.href = to.url.href;
	});
</script>

<svelte:document
	onvisibilitychange={() => {
		if (updated.current) reload();
	}}
/>
