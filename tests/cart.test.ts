import { describe, expect, it } from "vitest";
import { getProduct } from "@/lib/catalogue";
import {
  MAX_QTY,
  addItem,
  cartTotalCents,
  removeItem,
  sanitizeCart,
  setQty,
  type CartLine,
} from "@/lib/cart";

const macaron = getProduct("macaron")!; // 150 cents, min 12
const mojito = getProduct("virgin-mojito")!; // 450 cents, min 10

describe("cart", () => {
  it("adds a new product at its minimum quantity", () => {
    expect(addItem([], macaron)).toEqual([{ productId: "macaron", qty: 12 }]);
  });

  it("adding the same product again increases by the minimum, without duplicating the line", () => {
    const lines = addItem(addItem([], macaron), macaron);
    expect(lines).toEqual([{ productId: "macaron", qty: 24 }]);
  });

  it("computes the total in integer cents", () => {
    const lines = addItem(addItem([], macaron), mojito); // 12*150 + 10*450
    expect(cartTotalCents(lines)).toBe(6300);
  });

  it("never lets a quantity go below the product minimum or above the maximum", () => {
    const lines = addItem([], macaron);
    expect(setQty(lines, "macaron", 3)[0].qty).toBe(12);
    expect(setQty(lines, "macaron", -5)[0].qty).toBe(12);
    expect(setQty(lines, "macaron", Number.NaN)[0].qty).toBe(12);
    expect(setQty(lines, "macaron", 999999)[0].qty).toBe(MAX_QTY);
    expect(setQty(lines, "macaron", 30.6)[0].qty).toBe(31);
  });

  it("removes a line", () => {
    const lines = addItem(addItem([], macaron), mojito);
    expect(removeItem(lines, "macaron")).toEqual([{ productId: "virgin-mojito", qty: 10 }]);
  });

  it("returns 0 for an empty cart and ignores unknown products", () => {
    expect(cartTotalCents([])).toBe(0);
    expect(cartTotalCents([{ productId: "ghost", qty: 5 }])).toBe(0);
  });

  it("sanitizes untrusted stored data", () => {
    const raw: unknown = [
      { productId: "macaron", qty: 2 },
      { productId: "macaron", qty: 50 },
      { productId: "ghost", qty: 5 },
      { productId: "virgin-mojito", qty: "10" },
      null,
      "oops",
    ];
    const expected: CartLine[] = [{ productId: "macaron", qty: 12 }];
    expect(sanitizeCart(raw)).toEqual(expected);
    expect(sanitizeCart("not an array")).toEqual([]);
  });
});
