<script lang="ts">
	import { page } from '$app/state';
	import { adjust, type UnitSystem } from '#lib/amounts.ts';
	import { messages } from '#lib/messages.ts';
	import type { ShoppingItem } from '#lib/shopping.ts';
	import CheckList from './check-list.svelte';
	import type { CookProgress } from './cook-progress.svelte.ts';

	interface Props {
		list: ShoppingItem[];
		system: UnitSystem;
		progress: CookProgress;
	}

	let { list, system, progress }: Props = $props();
	const t = $derived(messages[page.data.lang]);
	const items = $derived(
		list.map((item) => {
			const amount = item.amounts.map((part) => t.amount(adjust(part, 1, system))).join(' + ');
			return { ...item, amount: item.more ? t.plusMore(amount) : amount };
		})
	);
</script>

<CheckList {items} {progress} />
