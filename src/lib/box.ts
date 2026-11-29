import { BOX_CATEGORIES, getProduct, isOrderable } from "./catalogue";

export const BOX_SIZES = [12, 24, 36, 48, 60, 100, 200] as const;
export type BoxSize = (typeof BOX_SIZES)[number];

/** Packaging and presentation fee per box, in cents. */
export const BOX_PACKAGING_CENTS: Record<BoxSize, number> = {
  12: 400,
  24: 600,
  36: 800,
  48: 1000,
  60: 1200,
  100: 1800,
  200: 3000,
};

/** Volume discount on the pieces, in percent. */
export function boxDiscountPercent(size: BoxSize): number {
  if (size >= 100) return 10;
  if (size >= 60) return 5;
  return 0;
}

export interface BoxItem {
  productId: string;
  qty: number;
}

export function isBoxSize(value: unknown): value is BoxSize {
  return typeof value === "number" && (BOX_SIZES as readonly number[]).includes(value);
}

export function boxPieceCount(items: readonly BoxItem[]): number {
  return items.reduce((sum, item) => sum + item.qty, 0);
}

/** Returns null when the box is valid, otherwise an i18n error key. */
export function validateBox(size: number, items: readonly BoxItem[]): "err.boxSize" | "err.boxItems" | "err.boxCount" | null {
  if (!isBoxSize(size)) return "err.boxSize";
  const seen = new Set<string>();
  for (const item of items) {
    const product = getProduct(item.productId);
    if (
      !product ||
      !BOX_CATEGORIES.includes(product.category) ||
      !isOrderable(product) ||
      !Number.isInteger(item.qty) ||
      item.qty < 1 ||
      seen.has(item.productId)
    ) {
      return "err.boxItems";
    }
    seen.add(item.productId);
  }
  if (boxPieceCount(items) !== size) return "err.boxCount";
  return null;
}

/** Price of one box in cents: pieces − volume discount + packaging. Assumes a valid box. */
export function boxPriceCents(size: BoxSize, items: readonly BoxItem[]): number {
  const pieces = items.reduce((sum, item) => {
    const product = getProduct(item.productId);
    return product ? sum + product.priceCents * item.qty : sum;
  }, 0);
  const discount = Math.round((pieces * boxDiscountPercent(size)) / 100);
  return pieces - discount + BOX_PACKAGING_CENTS[size];
}
