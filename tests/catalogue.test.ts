import { describe, expect, it } from "vitest";
import { CATEGORIES, PRODUCTS, getProduct, productsByCategory } from "@/lib/catalogue";
import { formatEUR, lineTotalCents } from "@/lib/money";
import { LANGS } from "@/lib/i18n";

describe("catalogue", () => {
  it("has at least 6 products in each of the 4 categories", () => {
    for (const category of CATEGORIES) {
      expect(productsByCategory(category).length).toBeGreaterThanOrEqual(6);
    }
    expect(productsByCategory("all")).toHaveLength(PRODUCTS.length);
  });

  it("uses unique ids", () => {
    expect(new Set(PRODUCTS.map((p) => p.id)).size).toBe(PRODUCTS.length);
  });

  it("stores prices as positive integer cents and a minimum quantity >= 1", () => {
    for (const product of PRODUCTS) {
      expect(Number.isInteger(product.priceCents)).toBe(true);
      expect(product.priceCents).toBeGreaterThan(0);
      expect(Number.isInteger(product.minQty)).toBe(true);
      expect(product.minQty).toBeGreaterThanOrEqual(1);
    }
  });

  it("contains no alcoholic product in the MVP", () => {
    expect(PRODUCTS.some((p) => p.alcoholic)).toBe(false);
  });

  it("has a name and description in every language", () => {
    for (const product of PRODUCTS) {
      for (const lang of LANGS) {
        expect(product.name[lang].trim()).not.toBe("");
        expect(product.description[lang].trim()).not.toBe("");
      }
    }
  });

  it("finds a product by id and returns undefined for an unknown id", () => {
    expect(getProduct("macaron")?.priceCents).toBe(150);
    expect(getProduct("does-not-exist")).toBeUndefined();
  });
});

describe("money", () => {
  it("formats cents as EUR in Belgian French", () => {
    expect(formatEUR(180, "fr").replace(/\s/g, " ")).toBe("1,80 €");
  });

  it("computes line totals with integers only", () => {
    expect(lineTotalCents(180, 24)).toBe(4320);
  });

  it("rejects non-integer amounts", () => {
    expect(() => formatEUR(1.5)).toThrow();
    expect(() => lineTotalCents(180, 1.5)).toThrow();
  });
});
