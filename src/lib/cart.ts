import { getProduct, isOrderable, unitPriceCents, type Product } from "./catalogue";
import { boxPriceCents, isBoxSize, validateBox, type BoxItem, type BoxSize } from "./box";

export const MAX_QTY = 2000;

export interface ProductLine {
  kind: "product";
  productId: string;
  variantId?: string;
  qty: number;
}

export interface BoxLine {
  kind: "box";
  id: string;
  size: BoxSize;
  items: BoxItem[];
  /** Number of identical boxes. */
  qty: number;
  message?: string;
}

export type CartLine = ProductLine | BoxLine;

export function lineKey(line: CartLine): string {
  return line.kind === "box" ? `box:${line.id}` : `p:${line.productId}:${line.variantId ?? ""}`;
}

/** Clamps a quantity between the product minimum and MAX_QTY (integers only). */
export function clampQty(product: Product, qty: number): number {
  const n = Number.isFinite(qty) ? Math.round(qty) : product.minQty;
  return Math.min(MAX_QTY, Math.max(product.minQty, n));
}

function clampBoxQty(qty: number): number {
  const n = Number.isFinite(qty) ? Math.round(qty) : 1;
  return Math.min(50, Math.max(1, n));
}

/** Adds a product; a new line starts at max(minimum, qty), an existing line grows. */
export function addItem(lines: CartLine[], product: Product, variantId?: string, qty?: number): CartLine[] {
  if (!isOrderable(product) || unitPriceCents(product, variantId) === undefined) return lines;
  const key = lineKey({ kind: "product", productId: product.id, variantId, qty: 0 });
  const existing = lines.find((line) => lineKey(line) === key);
  const add = qty ?? product.minQty;
  if (!existing) {
    return [...lines, { kind: "product", productId: product.id, variantId, qty: clampQty(product, add) }];
  }
  return lines.map((line) =>
    lineKey(line) === key ? { ...line, qty: clampQty(product, line.qty + add) } : line,
  );
}

export function addBox(lines: CartLine[], box: Omit<BoxLine, "kind" | "qty">, qty = 1): CartLine[] {
  if (validateBox(box.size, box.items)) return lines;
  return [...lines, { kind: "box", ...box, qty: clampBoxQty(qty) }];
}

export function setQty(lines: CartLine[], key: string, qty: number): CartLine[] {
  return lines.map((line) => {
    if (lineKey(line) !== key) return line;
    if (line.kind === "box") return { ...line, qty: clampBoxQty(qty) };
    const product = getProduct(line.productId);
    return product ? { ...line, qty: clampQty(product, qty) } : line;
  });
}

export function removeItem(lines: CartLine[], key: string): CartLine[] {
  return lines.filter((line) => lineKey(line) !== key);
}

/** Unit price of a line in cents, recomputed from the catalogue; undefined when invalid. */
export function lineUnitCents(line: CartLine): number | undefined {
  if (line.kind === "box") {
    return validateBox(line.size, line.items) ? undefined : boxPriceCents(line.size, line.items);
  }
  const product = getProduct(line.productId);
  if (!product || !isOrderable(product)) return undefined;
  return unitPriceCents(product, line.variantId);
}

/** A line can be ordered: known, orderable, priced, and at least the product minimum quantity. */
export function isValidLine(line: CartLine): boolean {
  if (lineUnitCents(line) === undefined || !Number.isInteger(line.qty) || line.qty < 1) return false;
  if (line.kind === "box") return line.qty <= 50;
  const product = getProduct(line.productId)!;
  return line.qty >= product.minQty && line.qty <= MAX_QTY;
}

/** Total in cents, always recomputed from the catalogue prices. Invalid lines are ignored. */
export function cartTotalCents(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => {
    const unit = lineUnitCents(line);
    return unit === undefined ? sum : sum + unit * line.qty;
  }, 0);
}

export function cartCount(lines: readonly CartLine[]): number {
  return lines.length;
}

/** Restores a cart from untrusted storage (localStorage), dropping invalid lines. */
export function sanitizeCart(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const result: CartLine[] = [];
  const keys = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const obj = item as Record<string, unknown>;
    if (obj.kind === "box") {
      const { id, size, items, qty, message } = obj;
      if (typeof id !== "string" || !isBoxSize(size) || !Array.isArray(items) || typeof qty !== "number") continue;
      const boxItems = items.filter(
        (i): i is BoxItem =>
          typeof i === "object" && i !== null && typeof i.productId === "string" && typeof i.qty === "number",
      );
      if (validateBox(size, boxItems)) continue;
      const line: BoxLine = {
        kind: "box",
        id,
        size,
        items: boxItems.map((i) => ({ productId: i.productId, qty: i.qty })),
        qty: clampBoxQty(qty),
        message: typeof message === "string" ? message.slice(0, 200) : undefined,
      };
      if (keys.has(lineKey(line))) continue;
      keys.add(lineKey(line));
      result.push(line);
      continue;
    }
    // "product" lines (v0.1 lines had no kind)
    const { productId, variantId, qty } = obj;
    if (typeof productId !== "string" || typeof qty !== "number") continue;
    if (variantId !== undefined && typeof variantId !== "string") continue;
    const product = getProduct(productId);
    if (!product || !isOrderable(product) || unitPriceCents(product, variantId) === undefined) continue;
    const line: ProductLine = { kind: "product", productId, variantId, qty: clampQty(product, qty) };
    if (keys.has(lineKey(line))) continue;
    keys.add(lineKey(line));
    result.push(line);
  }
  return result;
}
