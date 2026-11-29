import { z } from "zod";
import { contactSchema, makeReference, toFieldErrors, type FieldErrors } from "./validation";

export const CONTACT_SUBJECTS = ["question", "order", "quote", "allergy", "partnership", "feedback", "other"] as const;
export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

export const MESSAGE_STATUSES = ["new", "answered", "archived"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export const contactMessageSchema = contactSchema.extend({
  subject: z.enum(CONTACT_SUBJECTS, "err.subject"),
  orderReference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^KM[EO]-[A-Z2-9]{6}$/, "err.reference")
    .optional()
    .default(""),
  message: z.string().trim().min(10, "err.contactMessage").max(2000, "err.contactMessage"),
  consent: z.literal(true, "err.consent"),
  // Honeypot: real visitors never see nor fill this field.
  website: z.string().max(0, "err.generic").optional().default(""),
});

export interface ContactMessage {
  reference: string;
  createdAt: string;
  status: MessageStatus;
  name: string;
  email: string;
  phone: string;
  subject: ContactSubject;
  orderReference: string;
  message: string;
}

export type ContactResult = { ok: true; message: ContactMessage } | { ok: false; errors: FieldErrors };

export function processContact(input: unknown, now: Date = new Date()): ContactResult {
  const parsed = contactMessageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error) };
  const { name, email, phone, subject, orderReference, message } = parsed.data;
  return {
    ok: true,
    message: {
      reference: makeReference("KMM"),
      createdAt: now.toISOString(),
      status: "new",
      name,
      email,
      phone,
      subject,
      orderReference,
      message,
    },
  };
}
