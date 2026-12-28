<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';

	const t = $derived(messages[page.data.lang]);

	function toggle() {
		const root = document.documentElement;
		const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
		root.dataset.theme = theme;
		localStorage.setItem('crumb:theme', theme);
		const statusBar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
		statusBar.content = getComputedStyle(document.body).backgroundColor;
	}
</script>

<button
	type="button"
	class="grid size-11 shrink-0 place-items-center rounded-md text-ink hover:bg-shade print:hidden"
	aria-label={t.switchTheme}
	title={t.switchTheme}
	onclick={toggle}
>
	<svg
		viewBox="0 0 24 24"
		class="size-6 dark:hidden"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
	</svg>
	<svg
		viewBox="0 0 24 24"
		class="hidden size-6 dark:block"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		aria-hidden="true"
	>
		<circle cx="12" cy="12" r="4.5" />
		<path
			d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
		/>
	</svg>
</button>
