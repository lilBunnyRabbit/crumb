<script lang="ts">
	import { page } from '$app/state';
	import { messages } from '#lib/messages.ts';
	import { formatLeft, timers } from './cook-timers.svelte.ts';

	const t = $derived(messages[page.data.lang]);
	const action =
		'grid h-11 min-w-11 place-items-center rounded-md border border-current px-2 whitespace-nowrap hover:opacity-75 sm:px-4';
</script>

{#if timers.list.length}
	<ul
		class="mx-auto max-h-[45dvh] max-w-3xl space-y-2 overflow-y-auto print:hidden"
		aria-label={t.timers}
	>
		{#each timers.list as timer (timer.id)}
			{const about = $derived(`${timer.name}, ${timer.detail}`)}
			<li
				class={[
					'overflow-hidden rounded-md border border-rule shadow-card',
					timers.isDone(timer) ? 'bg-ink text-paper' : 'bg-paper'
				]}
			>
				<div
					class="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 pt-2 pb-3 sm:flex-nowrap sm:gap-5 sm:px-4 sm:pt-3"
				>
					{#if timers.isDone(timer)}
						<strong class="text-lg leading-tight sm:text-2xl" role="alert">{t.timeIsUp}</strong>
					{:else}
						<strong
							class={[
								'text-2xl tabular-nums sm:min-w-24 sm:text-3xl',
								timer.pausedLeft !== null && 'opacity-60'
							]}
							role="timer"
						>
							{formatLeft(timers.left(timer))}
						</strong>
					{/if}
					<a
						href={timer.href}
						class="-order-1 w-full truncate py-1 leading-snug hover:underline sm:order-none sm:w-auto sm:min-w-0 sm:flex-1"
					>
						<span class="font-bold sm:block sm:truncate">{timer.name}</span>
						<span class="ml-1 text-sm sm:ml-0 sm:block sm:truncate">{timer.detail}</span>
					</a>
					<div class="ml-auto flex shrink-0 gap-1.5 sm:gap-2">
						{#if !timers.isDone(timer)}
							<button
								type="button"
								class={action}
								aria-label="{timer.pausedLeft === null ? t.pause : t.resume}: {about}"
								onclick={() => timers.togglePause(timer)}
							>
								<svg
									viewBox="0 0 24 24"
									class="size-5 sm:hidden"
									fill="none"
									stroke="currentColor"
									stroke-width="2.5"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
								>
									<path d={timer.pausedLeft === null ? 'M8 5v14M16 5v14' : 'M8 5v14l11-7z'} />
								</svg>
								<span class="hidden sm:inline">
									{timer.pausedLeft === null ? t.pause : t.resume}
								</span>
							</button>
						{/if}
						<button
							type="button"
							class={action}
							aria-label="{t.addMinute}: {about}"
							onclick={() => timers.addMinute(timer)}
						>
							{t.addMinute}
						</button>
						{#if timers.isDone(timer)}
							<button
								type="button"
								class={action}
								aria-label="{t.stop}: {about}"
								onclick={() => timers.cancel(timer.id)}
							>
								{t.stop}
							</button>
						{:else}
							<button
								type="button"
								class={action}
								aria-label="{t.cancel}: {about}"
								onclick={() => timers.cancel(timer.id)}
							>
								<svg
									viewBox="0 0 24 24"
									class="size-5 sm:hidden"
									fill="none"
									stroke="currentColor"
									stroke-width="2.5"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
								>
									<path d="M6 6l12 12M18 6 6 18" />
								</svg>
								<span class="hidden sm:inline">{t.cancel}</span>
							</button>
						{/if}
					</div>
				</div>
				{#if !timers.isDone(timer)}
					<div
						class="h-1 origin-left bg-ink"
						style:transform="scaleX({timers.left(timer) / timer.duration})"
					></div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}
