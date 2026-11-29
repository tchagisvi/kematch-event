import { z } from "zod";
import type { MessageKey } from "./i18n";
import { MAX_QTY } from "./cart";
import { BOX_SIZES } from "./box";

/** Returns today's date + n days as YYYY-MM-DD (UTC). */
export function isoDatePlusDays(now: Date, days: number): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
  return d.toISOString().slice(0, 10);
}

export const contactSchema = z.object({
  name: z.string().trim().min(2, "err.name").max(100, "err.name"),
  email: z.string().trim().pipe(z.email("err.email")),
  phone: z
    .string()
    .trim()
    .regex(/^$|^\+?[0-9 ().-]{8,20}$/, "err.phone")
    .optional()
    .default(""),
});

export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "err.eventDate");

/** Cart lines as sent by the browser — prices are never accepted. */
export const cartLineSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("product"),
    productId: z.string().max(80),
    variantId: z.string().max(20).optional(),
    qty: z.number().int().min(1).max(MAX_QTY),
  }),
  z.object({
    kind: z.literal("box"),
    id: z.string().max(40),
    size: z.number().int().refine((s) => (BOX_SIZES as readonly number[]).includes(s), "err.boxSize"),
    items: z
      .array(z.object({ productId: z.string().max(80), qty: z.number().int().min(1).max(200) }))
      .max(60),
    qty: z.number().int().min(1).max(50),
    message: z.string().trim().max(200).optional(),
  }),
]);

export type FieldErrors = Record<string, MessageKey>;

/** Converts Zod issues into { "field.path": i18nKey }, keeping the first error per path. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path.filter((p) => typeof p === "string").join(".") || "form";
    if (errors[path]) continue;
    errors[path] = (issue.message.startsWith("err.") ? issue.message : "err.generic") as MessageKey;
  }
  return errors;
}

export function makeReference(prefix: "KME" | "KMO" | "KMM", random: () => number = Math.random): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref = "";
  for (let i = 0; i < 6; i++) ref += alphabet[Math.floor(random() * alphabet.length)];
  return `${prefix}-${ref}`;
}
