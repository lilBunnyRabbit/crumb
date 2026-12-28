const STORAGE_KEY = 'crumb:timers';
const RING_EVERY = 3_000;
const RING_FOR = 5 * 60_000;

export interface CookTimer {
	/** The same time in the same step always has the same id, so it cannot be started twice. */
	id: string;
	name: string;
	detail: string;
	href: string;
	duration: number;
	endsAt: number;
	/** Time left while paused; null while running. */
	pausedLeft: number | null;
}

export type NewCookTimer = Omit<CookTimer, 'endsAt' | 'pausedLeft'>;

export class CookTimers {
	list = $state<CookTimer[]>([]);
	private now = $state(0);
	private audio: AudioContext | undefined;
	private lastRing = 0;

	/** Timers outlive the page, because a dough can rest for longer than a phone keeps a tab open. */
	load(): void {
		this.now = Date.now();
		try {
			this.list = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
		} catch {
			this.list = [];
		}
	}

	onstorage(event: StorageEvent): void {
		if (event.key === STORAGE_KEY) this.load();
	}

	/** Browsers only allow sound after a click or tap, so call this during one. */
	allowSound(): void {
		if (!this.list.length) return;
		this.audio ??= new AudioContext();
		if (this.audio.state === 'suspended') void this.audio.resume();
	}

	isActive(id: string): boolean {
		return this.list.some((timer) => timer.id === id && !this.isDone(timer));
	}

	start(timer: NewCookTimer): void {
		if (this.isActive(timer.id)) return;
		this.now = Date.now();
		this.list = [
			...this.list.filter(({ id }) => id !== timer.id),
			{ ...timer, endsAt: this.now + timer.duration, pausedLeft: null }
		];
		this.allowSound();
		this.save();
	}

	cancel(id: string): void {
		this.list = this.list.filter((timer) => timer.id !== id);
		this.save();
	}

	togglePause(timer: CookTimer): void {
		this.now = Date.now();
		if (timer.pausedLeft === null) {
			timer.pausedLeft = this.left(timer);
		} else {
			timer.endsAt = this.now + timer.pausedLeft;
			timer.pausedLeft = null;
		}
		this.save();
	}

	addMinute(timer: CookTimer): void {
		this.now = Date.now();
		const left = this.left(timer) + 60_000;
		timer.duration = Math.max(timer.duration, left);
		if (timer.pausedLeft === null) timer.endsAt = this.now + left;
		else timer.pausedLeft = left;
		this.save();
	}

	left(timer: CookTimer): number {
		return timer.pausedLeft ?? Math.max(0, timer.endsAt - this.now);
	}

	isDone(timer: CookTimer): boolean {
		return this.left(timer) === 0;
	}

	tick(): void {
		this.now = Date.now();
		const ringing = this.list.some(
			(timer) => this.isDone(timer) && this.now - timer.endsAt < RING_FOR
		);
		if (ringing && this.now - this.lastRing >= RING_EVERY) this.ring();
	}

	private save(): void {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(this.list));
	}

	private ring(): void {
		this.lastRing = this.now;
		navigator.vibrate?.([300, 150, 300]);
		if (this.audio?.state !== 'running') return;
		for (let beep = 0; beep < 3; beep++) {
			const start = this.audio.currentTime + beep * 0.4;
			const tone = this.audio.createOscillator();
			const volume = this.audio.createGain();
			tone.frequency.value = 880;
			volume.gain.setValueAtTime(0.4, start);
			volume.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
			tone.connect(volume).connect(this.audio.destination);
			tone.start(start);
			tone.stop(start + 0.35);
		}
	}
}

/** One set for the whole site: a timer keeps running while you look at another recipe. */
export const timers = new CookTimers();

export function formatLeft(ms: number): string {
	const seconds = Math.ceil(ms / 1000);
	const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
	if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
	return parts
		.map((part, index) => (index ? String(part).padStart(2, '0') : String(part)))
		.join(':');
}
