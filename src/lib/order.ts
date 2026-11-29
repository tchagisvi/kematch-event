import { z } from "zod";
import { isValidLine, type CartLine } from "./cart";
import {
  MIN_ORDER_CENTS,
  ZONES,
  computeTotals,
  leadTimeDays,
  snapshotLines,
  type LineSnapshot,
  type Totals,
  type Zone,
} from "./checkout";
import {
  cartLineSchema,
  contactSchema,
  dateString,
  isoDatePlusDays,
  makeReference,
  toFieldErrors,
  type FieldErrors,
} from "./validation";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const TIME_SLOTS = ["morning", "afternoon", "evening"] as const;

export const orderSchema = z
  .object({
    customer: contactSchema.extend({
      phone: z.string().trim().regex(/^\+?[0-9 ().-]{8,20}$/, "err.phone"),
    }),
    zone: z.enum(ZONES, "err.zone"),
    address: z
      .object({
        street: z.string().trim().max(120).optional().default(""),
        postalCode: z.string().trim().max(10).optional().default(""),
        city: z.string().trim().max(80).optional().default(""),
      })
      .optional()
      .default({ street: "", postalCode: "", city: "" }),
    date: dateString,
    slot: z.enum(TIME_SLOTS, "err.slot"),
    promoCode: z.string().trim().max(30).optional().default(""),
    notes: z.string().trim().max(1000, "err.message").optional().default(""),
    acceptTerms: z.literal(true, "err.terms"),
    lines: z.array(cartLineSchema, "err.items").min(1, "err.items").max(80, "err.items"),
  })
  .superRefine((order, ctx) => {
    if (order.zone !== "pickup") {
      if (order.address.street.length < 3)
        ctx.addIssue({ code: "custom", path: ["address", "street"], message: "err.street" });
      if (!/^[1-9]\d{3}$/.test(order.address.postalCode))
        ctx.addIssue({ code: "custom", path: ["address", "postalCode"], message: "err.postalCode" });
      if (order.address.city.length < 2)
        ctx.addIssue({ code: "custom", path: ["address", "city"], message: "err.city" });
    }
  });

export type OrderInput = z.input<typeof orderSchema>;

export interface OrderRecord {
  reference: string;
  createdAt: string;
  status: OrderStatus;
  customer: { name: string; email: string; phone: string };
  zone: Zone;
  address: { street: string; postalCode: string; city: string };
  date: string;
  slot: (typeof TIME_SLOTS)[number];
  promoCode: string;
  notes: string;
  lines: LineSnapshot[];
  cart: CartLine[];
  totals: Totals;
}

export type OrderResult = { ok: true; order: OrderRecord } | { ok: false; errors: FieldErrors };

/** Validates an order; prices, discounts, delivery fee and lead time are all decided here. */
export function processOrder(input: unknown, now: Date = new Date()): OrderResult {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error) };
  const data = parsed.data;
  const lines = data.lines as CartLine[];
  const errors: FieldErrors = {};

  const linesValid = lines.every(isValidLine);
  if (!linesValid) errors.lines = "err.items";
  const minDate = isoDatePlusDays(now, leadTimeDays(lines));
  if (data.date < minDate) errors.date = "err.orderDate";

  const totals = computeTotals(lines, data.zone, data.promoCode);
  if (totals.promoError) errors.promoCode = totals.promoError;
  if (linesValid && totals.subtotalCents < MIN_ORDER_CENTS) errors.lines = "err.minOrder";
  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    order: {
      reference: makeReference("KMO"),
      createdAt: now.toISOString(),
      status: "pending",
      customer: data.customer,
      zone: data.zone,
      address: data.zone === "pickup" ? { street: "", postalCode: "", city: "" } : data.address,
      date: data.date,
      slot: data.slot,
      promoCode: data.promoCode.toUpperCase(),
      notes: data.notes,
      lines: snapshotLines(lines),
      cart: lines,
      totals,
    },
  };
}

/** Public view of an order for the tracking page (no address, no phone). */
export function publicOrderView(order: OrderRecord) {
  return {
    reference: order.reference,
    status: order.status,
    createdAt: order.createdAt,
    date: order.date,
    slot: order.slot,
    zone: order.zone,
    lines: order.lines,
    totals: order.totals,
  };
}
