import { describe, expect, it } from "vitest";
import { DICTIONARIES, LANGS, isLang, translate } from "@/lib/i18n";

describe("i18n", () => {
  const frKeys = Object.keys(DICTIONARIES.fr).sort();

  it.each(LANGS)("%s has exactly the same keys as French, none empty", (lang) => {
    expect(Object.keys(DICTIONARIES[lang]).sort()).toEqual(frKeys);
    for (const value of Object.values(DICTIONARIES[lang])) expect(value.trim()).not.toBe("");
  });

  it.each(LANGS)("%s keeps the same {placeholders} as French", (lang) => {
    for (const key of frKeys) {
      const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
      const k = key as keyof typeof DICTIONARIES.fr;
      expect(vars(DICTIONARIES[lang][k]), `${lang}:${key}`).toEqual(vars(DICTIONARIES.fr[k]));
    }
  });

  it("interpolates variables and leaves unknown ones untouched", () => {
    expect(translate("fr", "product.min", { n: 12 })).toBe("Minimum 12");
    expect(translate("es", "product.min", { n: 10 })).toBe("Mínimo 10");
    expect(translate("en", "product.min")).toBe("Minimum {n}");
  });

  it("validates language codes", () => {
    expect(isLang("nl")).toBe(true);
    expect(isLang("de")).toBe(false);
    expect(isLang(null)).toBe(false);
  });
});
