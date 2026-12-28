// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { Language } from '#lib/language.ts';

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			/** The language the page is in, for `<html lang>`. */
			lang?: Language;
		}
		interface PageData {
			lang: Language;
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
