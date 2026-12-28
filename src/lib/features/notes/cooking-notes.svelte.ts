import type { CookingNote } from '#lib/note.ts';

const STORAGE_KEY = 'crumb:notes';

interface Saved {
	notes: CookingNote[];
	/** IDs of notes the site does not have yet, or still has although they were deleted here. */
	unsent: string[];
}

/** Nothing is stored on devices that are not logged in, so visitors never ask the site for notes. */
function read(): Saved | null {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
	} catch {
		return null;
	}
}

/** The owner's notes. They are kept on the device first, so they can be written without a connection. */
export class CookingNotes {
	private saved = $state.raw<Saved | null>(null);
	/** The login ran out. The notes stay here until the owner logs in again. */
	expired = $state(false);
	private syncing: Promise<void> | undefined;

	get loggedIn(): boolean {
		return this.saved !== null;
	}

	load(): void {
		this.saved = read();
		void this.sync();
	}

	onstorage(event: StorageEvent): void {
		if (event.key === STORAGE_KEY) this.saved = read();
	}

	of(recipeId: string): CookingNote[] {
		return (this.saved?.notes ?? [])
			.filter((note) => note.recipeId === recipeId)
			.sort((a, b) => b.cookedAt.localeCompare(a.cookedAt));
	}

	isUnsent(id: string): boolean {
		return this.saved?.unsent.includes(id) ?? false;
	}

	save(note: CookingNote): void {
		this.change(({ notes, unsent }) => ({
			notes: [...notes.filter(({ id }) => id !== note.id), note],
			unsent: [...new Set([...unsent, note.id])]
		}));
		void this.sync();
	}

	remove(id: string): void {
		this.change(({ notes, unsent }) => ({
			notes: notes.filter((note) => note.id !== id),
			unsent: [...new Set([...unsent, id])]
		}));
		void this.sync();
	}

	/** Returns the status of the answer. */
	async logIn(password: string): Promise<number> {
		const { status, ok } = await fetch('/api/session', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ password })
		});
		if (ok) {
			this.write(read() ?? { notes: [], unsent: [] });
			this.expired = false;
			void this.sync();
		}
		return status;
	}

	/** Refuses while a note would be lost with it. */
	async logOut(): Promise<boolean> {
		await this.sync();
		if (this.saved?.unsent.length) return false;
		const response = await fetch('/api/session', { method: 'DELETE' }).catch(() => null);
		if (!response?.ok) return false;
		localStorage.removeItem(STORAGE_KEY);
		this.saved = null;
		this.expired = false;
		return true;
	}

	sync(): Promise<void> {
		this.syncing ??= this.exchange()
			.catch(() => {})
			.finally(() => (this.syncing = undefined));
		return this.syncing;
	}

	private async exchange(): Promise<void> {
		const failed = new Set<string>();
		const next = () => this.saved?.unsent.find((id) => !failed.has(id));
		while (this.saved) {
			for (let id = next(); id; id = next()) {
				if (!(await this.send(id))) failed.add(id);
			}
			const response = await this.ask('/api/v1/notes');
			if (!response.ok) return;
			const { notes: stored }: { notes: CookingNote[] } = await response.json();
			this.change(({ notes, unsent }) => ({
				notes: [
					...stored.filter(({ id }) => !unsent.includes(id)),
					...notes.filter(({ id }) => unsent.includes(id))
				],
				unsent
			}));
			// Something was written while this was waiting for the site.
			if (!next()) return;
		}
	}

	private async send(id: string): Promise<boolean> {
		const current = () => JSON.stringify(this.saved?.notes.find((note) => note.id === id));
		const sent = current();
		const response = await this.ask(
			`/api/v1/notes/${id}`,
			sent
				? { method: 'PUT', headers: { 'content-type': 'application/json' }, body: sent }
				: { method: 'DELETE' }
		);
		if (response.ok) {
			this.change(({ notes, unsent }) => ({
				notes,
				unsent: current() === sent ? unsent.filter((other) => other !== id) : unsent
			}));
		}
		return response.ok;
	}

	private async ask(address: string, init?: RequestInit): Promise<Response> {
		const response = await fetch(address, init);
		this.expired = response.status === 401;
		return response;
	}

	/** Starts from what is stored, because another tab may have changed it. */
	private change(update: (saved: Saved) => Saved): void {
		const saved = read();
		if (saved) this.write(update(saved));
		else this.saved = null;
	}

	private write(saved: Saved): void {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
		this.saved = saved;
	}
}

export const cookingNotes = new CookingNotes();
