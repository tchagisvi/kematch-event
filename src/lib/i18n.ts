import { fr, type Dictionary, type MessageKey } from "./messages/fr";
import { en } from "./messages/en";
import { nl } from "./messages/nl";
import { es } from "./messages/es";
import { zh } from "./messages/zh";

export type { MessageKey, Dictionary };

export const LANGS = ["fr", "en", "nl", "es", "zh"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "fr";

/** Language names written in their own language. */
export const LANG_LABELS: Record<Lang, string> = {
  fr: "Français",
  en: "English",
  nl: "Nederlands",
  es: "Español",
  zh: "中文",
};

/** BCP 47 tags for <html lang> and number/currency formatting. */
export const LANG_TAGS: Record<Lang, string> = {
  fr: "fr-BE",
  en: "en-GB",
  nl: "nl-BE",
  es: "es-ES",
  zh: "zh-Hans",
};

export const DICTIONARIES: Record<Lang, Dictionary> = { fr, en, nl, es, zh };

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}

export function translate(
  lang: Lang,
  key: MessageKey,
  vars: Record<string, string | number> = {},
): string {
  const template = DICTIONARIES[lang][key] ?? fr[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
