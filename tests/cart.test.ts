import { describe, expect, it } from "vitest";
import { getProduct } from "@/lib/catalogue";
import {
  MAX_QTY,
  addBox,
  addItem,
  cartTotalCents,
  lineKey,
  removeItem,
  sanitizeCart,
  setQty,
} from "@/lib/cart";

const macaron = getProduct("macaron")!; // 150 cents, min 12
const mojito = getProduct("virgin-mojito")!; // 450 cents, min 10
const bissap = getProduct("bissap")!;
const cocktail = getProduct("mojito")!;

describe("cart — products", () => {
  it("adds a new product at its minimum quantity", () => {
    expect(addItem([], macaron)).toEqual([{ kind: "product", productId: "macaron", variantId: undefined, qty: 12 }]);
  });

  it("adding the same product again increases the quantity without a new line", () => {
    const lines = addItem(addItem([], macaron), macaron);
    expect(lines).toHaveLength(1);
    expect(lines[0].qty).toBe(24);
  });

  it("computes the total in integer cents", () => {
    expect(cartTotalCents(addItem(addItem([], macaron), mojito))).toBe(12 * 150 + 10 * 450);
  });

  it("keeps quantities between the product minimum and the maximum", () => {
    const lines = addItem([], macaron);
    const key = lineKey(lines[0]);
    expect(setQty(lines, key, 3)[0].qty).toBe(12);
    expect(setQty(lines, key, Number.NaN)[0].qty).toBe(12);
    expect(setQty(lines, key, 999999)[0].qty).toBe(MAX_QTY);
  });

  it("requires a valid variant for products with variants, and prices by variant", () => {
    expect(addItem([], bissap)).toEqual([]);
    expect(addItem([], bissap, "nope")).toEqual([]);
    const lines = addItem([], bissap, "1l", 3);
    const oneLiter = bissap.variants!.find((v) => v.id === "1l")!.priceCents;
    expect(cartTotalCents(lines)).toBe(oneLiter * 3);
    // two variants of the same product are two lines
    expect(addItem(lines, bissap, "5l")).toHaveLength(2);
  });

  it("refuses alcoholic products (quote only)", () => {
    expect(cocktail.alcoholic).toBe(true);
    expect(addItem([], cocktail)).toEqual([]);
  });

  it("removes a line by key", () => {
    const lines = addItem(addItem([], macaron), mojito);
    expect(removeItem(lines, lineKey(lines[0]))).toHaveLength(1);
  });
});

describe("cart — boxes", () => {
  const items = [
    { productId: "macaron", qty: 6 },
    { productId: "samosa", qty: 6 },
  ];

  it("adds a valid box and prices it", () => {
    const lines = addBox([], { id: "b1", size: 12, items });
    expect(lines).toHaveLength(1);
    expect(cartTotalCents(lines)).toBeGreaterThan(0);
  });

  it("refuses an incomplete box", () => {
    expect(addBox([], { id: "b2", size: 24, items })).toEqual([]);
  });
});

describe("sanitizeCart", () => {
  it("keeps valid lines and drops invalid or tampered ones", () => {
    const raw: unknown = [
      { productId: "macaron", qty: 2 }, // v0.1 format, clamped to 12
      { kind: "product", productId: "macaron", qty: 50 }, // duplicate
      { kind: "product", productId: "ghost", qty: 5 },
      { kind: "product", productId: "mojito", qty: 30 }, // alcoholic
      { kind: "product", productId: "bissap", variantId: "1l", qty: 2 },
      { kind: "box", id: "x", size: 12, items: [{ productId: "macaron", qty: 12 }], qty: 1 },
      { kind: "box", id: "y", size: 13, items: [{ productId: "macaron", qty: 13 }], qty: 1 },
      null,
      "oops",
    ];
    const result = sanitizeCart(raw);
    expect(result.map((l) => lineKey(l))).toEqual(["p:macaron:", "p:bissap:1l", "box:x"]);
    expect(result[0].qty).toBe(12);
    expect(sanitizeCart("not an array")).toEqual([]);
  });
});
