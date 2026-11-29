import { z } from "zod";
import { getProduct } from "./catalogue";
import { cartTotalCents, MAX_QTY, type CartLine } from "./cart";
import type { MessageKey } from "./i18n";

export const EVENT_TYPES = ["wedding", "birthday", "baptism", "babyshower", "corporate", "other"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const MIN_DAYS_AHEAD = 7;

/** Returns today's date + n days as YYYY-MM-DD (UTC). */
export function isoDatePlusDays(now: Date, days: number): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
  return d.toISOString().slice(0, 10);
}

/**
 * Quote request schema, shared by the browser form and the API route.
 * Error messages are i18n keys so each side can translate them.
 */
export function makeQuoteSchema(now: Date) {
  const minDate = isoDatePlusDays(now, MIN_DAYS_AHEAD);
  return z.object({
    name: z.string().trim().min(2, "err.name").max(100, "err.name"),
    email: z.string().trim().pipe(z.email("err.email")),
    phone: z
      .string()
      .trim()
      .regex(/^$|^\+?[0-9 ().-]{8,20}$/, "err.phone")
      .optional()
      .default(""),
    eventType: z.enum(EVENT_TYPES, "err.eventType"),
    eventDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "err.eventDate")
      .refine((value) => value >= minDate, "err.eventDate"),
    guests: z.coerce.number("err.guests").int("err.guests").min(10, "err.guests").max(500, "err.guests"),
    location: z.string().trim().min(2, "err.location").max(120, "err.location"),
    message: z.string().trim().max(1000, "err.message").optional().default(""),
    items: z
      .array(
        z.object({
          productId: z.string(),
          qty: z.number().int().max(MAX_QTY),
        }),
        "err.items",
      )
      .min(1, "err.items")
      .refine(
        (items) =>
          items.every((item) => {
            const product = getProduct(item.productId);
            return product !== undefined && !product.alcoholic && item.qty >= product.minQty;
          }) && new Set(items.map((i) => i.productId)).size === items.length,
        "err.items",
      ),
  });
}

export type QuoteRequest = z.infer<ReturnType<typeof makeQuoteSchema>>;
export type FieldErrors = Partial<Record<keyof QuoteRequest, MessageKey>>;

export type QuoteResult =
  | { ok: true; reference: string; totalCents: number; request: QuoteRequest }
  | { ok: false; errors: FieldErrors };

/** Converts Zod issues into { field: i18nKey }, keeping the first error per field. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof QuoteRequest | undefined;
    if (!field || errors[field]) continue;
    errors[field] = (issue.message.startsWith("err.") ? issue.message : "err.generic") as MessageKey;
  }
  return errors;
}

export function makeReference(random: () => number = Math.random): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref = "";
  for (let i = 0; i < 6; i++) ref += alphabet[Math.floor(random() * alphabet.length)];
  return `KME-${ref}`;
}

/**
 * Validates a quote request and recomputes the total from the catalogue.
 * Prices sent by the browser are never used.
 */
export function processQuote(input: unknown, now: Date = new Date()): QuoteResult {
  const parsed = makeQuoteSchema(now).safeParse(input);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error) };
  const lines: CartLine[] = parsed.data.items;
  return {
    ok: true,
    reference: makeReference(),
    totalCents: cartTotalCents(lines),
    request: parsed.data,
  };
}
