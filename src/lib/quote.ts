import { z } from "zod";
import { cartTotalCents, isValidLine, type CartLine } from "./cart";
import { snapshotLines, type LineSnapshot } from "./checkout";
import { estimateQuote, type Estimate, type QuoteLine } from "./estimate";
import {
  cartLineSchema,
  contactSchema,
  dateString,
  isoDatePlusDays,
  makeReference,
  toFieldErrors,
  type FieldErrors,
} from "./validation";

export { isoDatePlusDays };

export const EVENT_TYPES = [
  "wedding",
  "engagement",
  "birthday",
  "baptism",
  "babyshower",
  "corporate",
  "ceremony",
  "reception",
  "other",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const BUDGETS = ["lt500", "500-1000", "1000-2500", "2500-5000", "5000-10000", "gt10000"] as const;

export const SERVICES = [
  "sweets",
  "savory",
  "mocktailBar",
  "cocktailBar",
  "drinks",
  "cake",
  "sweetTable",
  "decoration",
  "flowers",
  "staff",
] as const;
export type Service = (typeof SERVICES)[number];

export const PACKAGES = ["essentielle", "elegance", "prestige", "royal"] as const;
export type PackageId = (typeof PACKAGES)[number];

export const CAKE_TYPES = ["wedding", "layer", "birthday", "baptism", "number", "bento", "corporate"] as const;
export type CakeType = (typeof CAKE_TYPES)[number];
export const CAKE_FLAVORS = [
  "vanilla",
  "chocolate",
  "redVelvet",
  "lemon",
  "strawberry",
  "passion",
  "pistachio",
  "coconut",
  "caramel",
] as const;
export const CAKE_FROSTINGS = ["buttercream", "fondant", "ganache", "naked", "whippedCream"] as const;
export const CAKE_STYLES = ["classic", "floral", "modern", "rustic", "royal", "kids"] as const;

export const QUOTE_STATUSES = ["pending", "under_review", "quoted", "accepted", "rejected", "cancelled"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const MIN_DAYS_AHEAD = 7;

export const cakeSchema = z.object({
  type: z.enum(CAKE_TYPES, "err.cakeType"),
  servings: z.coerce.number("err.servings").int("err.servings").min(6, "err.servings").max(500, "err.servings"),
  tiers: z.coerce.number().int().min(1, "err.tiers").max(7, "err.tiers"),
  flavors: z.array(z.enum(CAKE_FLAVORS)).min(1, "err.flavors").max(3, "err.flavors"),
  filling: z.string().trim().max(80).optional().default(""),
  frosting: z.enum(CAKE_FROSTINGS, "err.frosting"),
  colors: z.string().trim().max(80).optional().default(""),
  style: z.enum(CAKE_STYLES, "err.style"),
  flowers: z.boolean().optional().default(false),
  inscription: z.string().trim().max(60, "err.inscription").optional().default(""),
});

export function makeQuoteSchema(now: Date) {
  const minDate = isoDatePlusDays(now, MIN_DAYS_AHEAD);
  return z.object({
    contact: contactSchema,
    eventType: z.enum(EVENT_TYPES, "err.eventType"),
    eventDate: dateString.refine((value) => value >= minDate, "err.eventDate"),
    guests: z.coerce.number("err.guests").int("err.guests").min(10, "err.guests").max(1000, "err.guests"),
    location: z.string().trim().min(2, "err.location").max(120, "err.location"),
    budget: z.enum(BUDGETS, "err.budget"),
    services: z.array(z.enum(SERVICES)).max(SERVICES.length).optional().default([]),
    packageId: z.enum(PACKAGES).optional(),
    theme: z.string().trim().max(120).optional().default(""),
    colors: z.string().trim().max(120).optional().default(""),
    installation: z.boolean().optional().default(false),
    cake: cakeSchema.optional(),
    message: z.string().trim().max(1000, "err.message").optional().default(""),
    items: z.array(cartLineSchema).max(80).optional().default([]),
  });
}

export type QuoteInput = z.input<ReturnType<typeof makeQuoteSchema>>;
export type QuoteData = z.output<ReturnType<typeof makeQuoteSchema>>;

export interface QuoteRecord extends Omit<QuoteData, "items"> {
  reference: string;
  createdAt: string;
  status: QuoteStatus;
  items: LineSnapshot[];
  /** Indicative total of the selected catalogue items (cents). Complex services are priced manually. */
  estimatedCents: number;
  /** Detailed automatic estimate computed from the request (see estimate.ts). */
  estimate?: Estimate;
  /** Final detailed quote written by KEMATCH in the admin (lines + total). */
  quoteLines?: QuoteLine[];
  /** Amount quoted by KEMATCH (cents), set from the admin dashboard. */
  quotedCents?: number;
  adminNote?: string;
}

/** Estimate from validated quote data (server) or from the form state (browser). */
export function estimateFromQuote(data: {
  guests: number;
  packageId?: PackageId;
  services: Service[];
  installation: boolean;
  cake?: { type: CakeType; servings: number; tiers: number; frosting: string; style: string; flowers?: boolean };
  catalogueCents: number;
}): Estimate {
  return estimateQuote({
    guests: data.guests,
    packageId: data.packageId,
    services: data.services,
    installation: data.installation,
    cake: data.cake ? { ...data.cake, flowers: Boolean(data.cake.flowers) } : undefined,
    catalogueCents: data.catalogueCents,
  });
}

export type QuoteResult = { ok: true; quote: QuoteRecord } | { ok: false; errors: FieldErrors };

/** Public view of a quote for the tracking page (no contact details, no internal note). */
export function publicQuoteView(q: QuoteRecord) {
  return {
    reference: q.reference,
    status: q.status,
    createdAt: q.createdAt,
    eventType: q.eventType,
    eventDate: q.eventDate,
    guests: q.guests,
    packageId: q.packageId,
    quotedCents: q.status === "quoted" || q.status === "accepted" ? q.quotedCents : undefined,
    quoteLines: q.status === "quoted" || q.status === "accepted" ? q.quoteLines : undefined,
    estimate: q.estimate,
  };
}

/** Validates a quote request and recomputes the estimate from the catalogue (browser prices are never used). */
export function processQuote(input: unknown, now: Date = new Date()): QuoteResult {
  const parsed = makeQuoteSchema(now).safeParse(input);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error) };
  const { items, ...rest } = parsed.data;
  const lines = items as CartLine[];
  if (!lines.every(isValidLine)) {
    return { ok: false, errors: { items: "err.items" } };
  }
  if (!rest.services.length && !rest.packageId && !rest.cake && !lines.length) {
    return { ok: false, errors: { services: "err.services" } };
  }
  return {
    ok: true,
    quote: {
      ...rest,
      reference: makeReference("KME"),
      createdAt: now.toISOString(),
      status: "pending",
      items: snapshotLines(lines),
      estimatedCents: cartTotalCents(lines),
      estimate: estimateFromQuote({ ...rest, catalogueCents: cartTotalCents(lines) }),
    },
  };
}
