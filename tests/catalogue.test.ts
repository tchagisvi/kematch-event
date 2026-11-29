import { describe, expect, it } from "vitest";
import { CATEGORIES, PRODUCTS, filterProducts, getProduct, isOrderable, productsByCategory, unitPriceCents } from "@/lib/catalogue";
import { formatEUR, lineTotalCents } from "@/lib/money";
import { LANGS } from "@/lib/i18n";

describe("catalogue data", () => {
  it("covers the 6 categories with the full KEMATCH offer", () => {
    for (const category of CATEGORIES) expect(productsByCategory(category).length).toBeGreaterThanOrEqual(10);
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(150);
  });

  it("uses unique kebab-case ids", () => {
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length);
    for (const p of PRODUCTS) expect(p.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("stores prices as positive integer cents, including variants", () => {
    for (const p of PRODUCTS) {
      expect(Number.isInteger(p.priceCents) && p.priceCents > 0).toBe(true);
      expect(p.minQty).toBeGreaterThanOrEqual(1);
      for (const v of p.variants ?? []) expect(Number.isInteger(v.priceCents) && v.priceCents > 0).toBe(true);
    }
  });

  it("has a name and description in every language", () => {
    for (const p of PRODUCTS) for (const lang of LANGS) {
      expect(p.name[lang].trim()).not.toBe("");
      expect(p.description[lang].trim()).not.toBe("");
    }
  });

  it("only alcoholic products are cocktails, and they are not orderable online", () => {
    for (const p of PRODUCTS) {
      expect(p.alcoholic).toBe(p.category === "cocktail");
      expect(isOrderable(p)).toBe(!p.alcoholic);
    }
  });

  it("drinks have the 7 volumes and priceCents is the cheapest one", () => {
    for (const p of productsByCategory("drink")) {
      expect(p.variants?.map((v) => v.id)).toEqual(["250ml", "330ml", "500ml", "1l", "2l", "3l", "5l"]);
      expect(p.priceCents).toBe(Math.min(...p.variants!.map((v) => v.priceCents)));
    }
  });

  it("resolves unit prices for simple products and variants", () => {
    expect(unitPriceCents(getProduct("macaron")!)).toBe(150);
    expect(unitPriceCents(getProduct("macaron")!, "1l")).toBeUndefined();
    expect(unitPriceCents(getProduct("bissap")!, "1l")).toBeGreaterThan(0);
    expect(getProduct("does-not-exist")).toBeUndefined();
  });
});

describe("filterProducts", () => {
  it("searches accent-insensitively in the chosen language", () => {
    const results = filterProducts({ query: "eclair" });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((p) => /éclair|eclair/i.test(p.name.fr))).toBe(true);
  });

  it("filters by category, tags, colour and max price, and sorts", () => {
    const sweetChoc = filterProducts({ category: "sweet", tags: ["chocolate"] });
    expect(sweetChoc.length).toBeGreaterThan(0);
    expect(sweetChoc.every((p) => p.category === "sweet" && p.tags.includes("chocolate"))).toBe(true);
    expect(filterProducts({ colors: ["blue"] }).every((p) => p.colors.includes("blue"))).toBe(true);
    expect(filterProducts({ maxPriceCents: 200 }).every((p) => p.priceCents <= 200)).toBe(true);
    const asc = filterProducts({ sort: "price-asc" }).map((p) => p.priceCents);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
  });
});

describe("money", () => {
  it("formats cents as EUR in Belgian French", () => {
    expect(formatEUR(180, "fr").replace(/\s/g, " ")).toBe("1,80 €");
  });
  it("computes line totals with integers only and rejects floats", () => {
    expect(lineTotalCents(180, 24)).toBe(4320);
    expect(() => formatEUR(1.5)).toThrow();
  });
});
