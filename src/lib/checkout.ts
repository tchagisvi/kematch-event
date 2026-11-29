import { getProduct, getVariant } from "./catalogue";
import { lineUnitCents, type CartLine } from "./cart";

export const ZONES = ["pickup", "brussels", "brabant", "wallonia", "flanders"] as const;
export type Zone = (typeof ZONES)[number];

export interface ZoneRule {
  feeCents: number;
  /** Delivery is free from this subtotal (cents). */
  freeFromCents?: number;
}

export const ZONE_RULES: Record<Zone, ZoneRule> = {
  pickup: { feeCents: 0 },
  brussels: { feeCents: 1500, freeFromCents: 30000 },
  brabant: { feeCents: 2500, freeFromCents: 50000 },
  wallonia: { feeCents: 4000, freeFromCents: 80000 },
  flanders: { feeCents: 4000, freeFromCents: 80000 },
};

export const MIN_ORDER_CENTS = 3000;
export const DEFAULT_LEAD_DAYS = 2;

export interface PromoRule {
  percent?: number;
  fixedCents?: number;
  minSubtotalCents: number;
}

/** Demo promotion codes (to be managed by the owner in a later version). */
export const PROMO_CODES: Record<string, PromoRule> = {
  BIENVENUE10: { percent: 10, minSubtotalCents: 5000 },
  MARIAGE2027: { percent: 5, minSubtotalCents: 30000 },
  KEMATCH20: { fixedCents: 2000, minSubtotalCents: 15000 },
};

export type PromoError = "err.promoUnknown" | "err.promoMin";

export function promoDiscountCents(
  code: string | undefined,
  subtotalCents: number,
): { discountCents: number; error?: PromoError } {
  const normalized = code?.trim().toUpperCase();
  if (!normalized) return { discountCents: 0 };
  const rule = PROMO_CODES[normalized];
  if (!rule) return { discountCents: 0, error: "err.promoUnknown" };
  if (subtotalCents < rule.minSubtotalCents) return { discountCents: 0, error: "err.promoMin" };
  const raw = rule.percent ? Math.round((subtotalCents * rule.percent) / 100) : (rule.fixedCents ?? 0);
  return { discountCents: Math.min(raw, subtotalCents) };
}

export function deliveryFeeCents(zone: Zone, subtotalCents: number): number {
  const rule = ZONE_RULES[zone];
  if (rule.freeFromCents !== undefined && subtotalCents >= rule.freeFromCents) return 0;
  return rule.feeCents;
}

export interface Totals {
  subtotalCents: number;
  discountCents: number;
  deliveryCents: number;
  totalCents: number;
  promoError?: PromoError;
}

export function computeTotals(lines: readonly CartLine[], zone: Zone, promoCode?: string): Totals {
  const subtotalCents = lines.reduce((sum, line) => {
    const unit = lineUnitCents(line);
    return unit === undefined ? sum : sum + unit * line.qty;
  }, 0);
  const promo = promoDiscountCents(promoCode, subtotalCents);
  const deliveryCents = deliveryFeeCents(zone, subtotalCents - promo.discountCents);
  return {
    subtotalCents,
    discountCents: promo.discountCents,
    deliveryCents,
    totalCents: subtotalCents - promo.discountCents + deliveryCents,
    promoError: promo.error,
  };
}

/** Days of preparation needed for the whole cart (the slowest item wins). */
export function leadTimeDays(lines: readonly CartLine[]): number {
  let days = DEFAULT_LEAD_DAYS;
  for (const line of lines) {
    const ids = line.kind === "box" ? line.items.map((i) => i.productId) : [line.productId];
    for (const id of ids) days = Math.max(days, getProduct(id)?.leadTimeDays ?? DEFAULT_LEAD_DAYS);
  }
  return days;
}

export interface LineSnapshot {
  label: string;
  detail?: string;
  unitCents: number;
  qty: number;
  totalCents: number;
}

/** Frozen description of the lines, stored with the order so later catalogue edits don't change it. */
export function snapshotLines(lines: readonly CartLine[]): LineSnapshot[] {
  return lines.flatMap((line) => {
    const unit = lineUnitCents(line);
    if (unit === undefined) return [];
    if (line.kind === "box") {
      const detail = line.items
        .map((i) => `${getProduct(i.productId)?.name.fr ?? i.productId} ×${i.qty}`)
        .join(", ");
      return [{ label: `Box gourmande ${line.size} pièces`, detail: line.message ? `${detail} — « ${line.message} »` : detail, unitCents: unit, qty: line.qty, totalCents: unit * line.qty }];
    }
    const product = getProduct(line.productId)!;
    const variant = getVariant(product, line.variantId);
    return [{ label: variant ? `${product.name.fr} (${variant.label})` : product.name.fr, unitCents: unit, qty: line.qty, totalCents: unit * line.qty }];
  });
}
