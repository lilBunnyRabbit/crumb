/** Languages a recipe can be translated into. English is always the main text. */
export const TRANSLATION_LANGUAGES = ['sl'] as const;
export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];

export const LANGUAGES = ['en', ...TRANSLATION_LANGUAGES] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_COOKIE = 'crumb-lang';
/** One year, in seconds. */
export const LANGUAGE_COOKIE_AGE = 365 * 24 * 60 * 60;

export function readLanguage(value: string | null | undefined): Language | undefined {
	return LANGUAGES.find((language) => language === value);
}
