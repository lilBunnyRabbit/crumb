/** Languages a recipe can be translated into. English is always the main text. */
export const TRANSLATION_LANGUAGES = ['sl'] as const;
export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];

export const LANGUAGES = ['en', ...TRANSLATION_LANGUAGES] as const;
export type Language = (typeof LANGUAGES)[number];

export function readLanguage(value: string | null | undefined): Language | undefined {
	return LANGUAGES.find((language) => language === value);
}
