// Supported languages. To add one: create messages/<code>.json (copy en.json),
// translate it, then add the code and its name below.
export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

/** Shown in the language switcher, in their own language. */
export const localeNames: Record<Locale, string> = {
  fr: "Français",
  en: "English",
};

/** Cookie that remembers the language picked in the switcher. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
