import { getProduct, type Product } from "./catalogue";
import { lineTotalCents } from "./money";

export const MAX_QTY = 2000;

export interface CartLine {
  productId: string;
  qty: number;
}

/** Clamps a quantity between the product minimum and MAX_QTY (integers only). */
export function clampQty(product: Product, qty: number): number {
  const n = Number.isFinite(qty) ? Math.round(qty) : product.minQty;
  return Math.min(MAX_QTY, Math.max(product.minQty, n));
}

/** Adds a product; a new line starts at the product minimum, an existing line grows by the minimum. */
export function addItem(lines: CartLine[], product: Product): CartLine[] {
  const existing = lines.find((line) => line.productId === product.id);
  if (!existing) return [...lines, { productId: product.id, qty: product.minQty }];
  return lines.map((line) =>
    line.productId === product.id
      ? { ...line, qty: clampQty(product, line.qty + product.minQty) }
      : line,
  );
}

export function setQty(lines: CartLine[], productId: string, qty: number): CartLine[] {
  const product = getProduct(productId);
  if (!product) return lines;
  return lines.map((line) =>
    line.productId === productId ? { ...line, qty: clampQty(product, qty) } : line,
  );
}

export function removeItem(lines: CartLine[], productId: string): CartLine[] {
  return lines.filter((line) => line.productId !== productId);
}

/** Total in cents, always recomputed from the catalogue prices. Unknown products are ignored. */
export function cartTotalCents(lines: CartLine[]): number {
  return lines.reduce((sum, line) => {
    const product = getProduct(line.productId);
    return product ? sum + lineTotalCents(product.priceCents, line.qty) : sum;
  }, 0);
}

/** Restores a cart from untrusted storage (localStorage), dropping invalid lines. */
export function sanitizeCart(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const result: CartLine[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const { productId, qty } = item as Record<string, unknown>;
    if (typeof productId !== "string" || typeof qty !== "number") continue;
    const product = getProduct(productId);
    if (!product || result.some((line) => line.productId === productId)) continue;
    result.push({ productId, qty: clampQty(product, qty) });
  }
  return result;
}
