import type { Lang } from "./i18n";

const LOCALES: Record<Lang, string> = {
  fr: "fr-BE",
  en: "en-IE",
  nl: "nl-BE",
  es: "es-ES",
  zh: "zh-CN",
};

/** Formats an amount stored in integer cents as EUR. Money is never handled as floats. */
export function formatEUR(cents: number, lang: Lang = "fr"): string {
  if (!Number.isInteger(cents)) throw new Error("Amount must be an integer number of cents");
  return new Intl.NumberFormat(LOCALES[lang], { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
}

/** Multiplies a unit price (cents) by a quantity, keeping integer arithmetic. */
export function lineTotalCents(unitCents: number, qty: number): number {
  if (!Number.isInteger(unitCents) || !Number.isInteger(qty)) {
    throw new Error("Price and quantity must be integers");
  }
  return unitCents * qty;
}
