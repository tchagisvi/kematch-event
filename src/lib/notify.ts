import { translate, type MessageKey } from "./i18n";
import { formatEUR } from "./money";
import type { OrderRecord } from "./order";
import type { QuoteRecord } from "./quote";

/** wa.me link; without a number WhatsApp lets the user pick the contact. */
export function whatsappUrl(number: string | undefined, text: string): string {
  const digits = (number ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** French labels: the summary is read by the owner (WhatsApp / email). */
const fr = (key: MessageKey) => translate("fr", key);

export function quoteSummary(q: QuoteRecord): string {
  const [day, month, year] = [q.eventDate.slice(8, 10), q.eventDate.slice(5, 7), q.eventDate.slice(0, 4)];
  return [
    `Demande de devis ${q.reference}`,
    `Nom : ${q.contact.name}`,
    `E-mail : ${q.contact.email}`,
    q.contact.phone ? `Téléphone : ${q.contact.phone}` : "",
    `Événement : ${fr(`eventType.${q.eventType}`)} — le ${day}/${month}/${year} — ${q.guests} invités — ${q.location}`,
    `Budget : ${fr(`budget.${q.budget}`)}`,
    q.packageId ? `Formule : ${fr(`package.${q.packageId}`)}` : "",
    q.services.length ? `Prestations : ${q.services.map((s) => fr(`service.${s}`)).join(", ")}` : "",
    q.installation ? "Installation sur place souhaitée" : "",
    q.theme ? `Thème : ${q.theme}` : "",
    q.colors ? `Couleurs : ${q.colors}` : "",
    q.cake
      ? `Gâteau : ${fr(`cakeType.${q.cake.type}`)}, ${q.cake.servings} parts, ${q.cake.tiers} étage(s), ${q.cake.flavors.map((f) => fr(`flavor.${f}`)).join(" / ")}, ${fr(`frosting.${q.cake.frosting}`)}, style ${fr(`style.${q.cake.style}`).toLowerCase()}${q.cake.flowers ? ", avec fleurs" : ""}${q.cake.filling ? `, garniture : ${q.cake.filling}` : ""}${q.cake.colors ? `, couleurs : ${q.cake.colors}` : ""}${q.cake.inscription ? `, inscription « ${q.cake.inscription} »` : ""}`
      : "",
    ...q.items.map((l) => `- ${l.label} × ${l.qty}`),
    ...(q.estimate && q.estimate.totalCents > 0
      ? [
          "",
          "Estimation détaillée :",
          ...q.estimate.lines.map(
            (l) => `- ${l.labelKey ? fr(l.labelKey) : l.label}${l.detail ? ` (${l.detail})` : ""} : ${l.included ? "inclus" : formatEUR(l.amountCents)}`,
          ),
          `Total estimé : ${formatEUR(q.estimate.totalCents)} (fourchette ${formatEUR(q.estimate.lowCents)} – ${formatEUR(q.estimate.highCents)})`,
          "",
        ]
      : []),
    q.message ? `Message : ${q.message}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function orderSummary(o: OrderRecord): string {
  return [
    `Commande ${o.reference}`,
    `Client : ${o.customer.name} — ${o.customer.phone} — ${o.customer.email}`,
    o.zone === "pickup"
      ? `Retrait le ${o.date} — ${fr(`slot.${o.slot}`)}`
      : `Livraison le ${o.date} — ${fr(`slot.${o.slot}`)} :${o.address.street}, ${o.address.postalCode} ${o.address.city}`,
    ...o.lines.map((l) => `- ${l.label} × ${l.qty} = ${formatEUR(l.totalCents)}`),
    o.totals.discountCents ? `Remise (${o.promoCode}) : -${formatEUR(o.totals.discountCents)}` : "",
    `Livraison : ${formatEUR(o.totals.deliveryCents)}`,
    `Total : ${formatEUR(o.totals.totalCents)}`,
    o.notes ? `Notes : ${o.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Sends a notification email to the owner through Resend when RESEND_API_KEY and NOTIFY_EMAIL
 * are configured. Never throws: a failed email must not lose the order or quote (already stored).
 */
export async function notifyOwner(subject: string, text: string, replyTo?: string): Promise<boolean> {
  const to = process.env.NOTIFY_EMAIL;
  if (!to) return false;
  return (await sendEmail({ to, subject, text, replyTo })).sent;
}

/** Sender address: a verified domain in production (EMAIL_FROM), Resend's test sender otherwise. */
export function emailFrom(): string {
  return process.env.EMAIL_FROM || process.env.NOTIFY_FROM || "KEMATCH EVENT <onboarding@resend.dev>";
}

export interface EmailAttachment {
  filename: string;
  /** Raw bytes; sent base64-encoded to Resend. */
  content: Uint8Array;
}

export type SendResult = { sent: true; id?: string } | { sent: false; reason: "not_configured" | "rejected" | "network"; message?: string };

/**
 * Sends an email through the Resend API (https://resend.com/docs/api-reference/emails/send-email).
 * Never throws. Without a verified domain, Resend only delivers to the account owner's address:
 * its error message is returned so the admin understands why.
 */
export async function sendEmail(email: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "not_configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: emailFrom(),
        to: [email.to],
        subject: email.subject,
        text: email.text,
        html: email.html,
        reply_to: email.replyTo,
        attachments: email.attachments?.map((a) => ({ filename: a.filename, content: Buffer.from(a.content).toString("base64") })),
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    return res.ok ? { sent: true, id: json.id } : { sent: false, reason: "rejected", message: json.message };
  } catch {
    return { sent: false, reason: "network" };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Branded email sent to the customer with the PDF quote attached. */
export function quoteEmail(q: QuoteRecord, totalCents: number): { subject: string; text: string; html: string } {
  const subject = `Votre devis KEMATCH EVENT ${q.reference}`;
  const intro = `Bonjour ${q.contact.name},`;
  const body = `Merci pour votre demande. Vous trouverez en pièce jointe votre devis détaillé (${q.reference}) pour votre événement du ${q.eventDate.split("-").reverse().join("/")} : ${formatEUR(totalCents)} TVA comprise.`;
  const next = "Pour confirmer la date, il suffit de nous répondre ou de nous écrire sur WhatsApp ; un acompte de 30 % valide la réservation.";
  const note = q.adminNote ? q.adminNote : "";
  const text = [intro, "", body, "", note, note ? "" : "", next, "", "KEMATCH EVENT — Moments mémorables ensemble"].join("\n");
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#FAF7F2;font-family:Arial,Helvetica,sans-serif;color:#3a2a20">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2;padding:24px 0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #F5C5A6">
<tr><td style="background:#C93420;height:6px"></td></tr>
<tr><td style="padding:28px 32px 8px">
<p style="margin:0;font-family:Georgia,serif;font-size:24px;color:#C93420;font-weight:bold">KEMATCH EVENT</p>
<p style="margin:4px 0 0;font-size:11px;letter-spacing:3px;color:#C18A50">MOMENTS MÉMORABLES ENSEMBLE</p></td></tr>
<tr><td style="padding:16px 32px;font-size:15px;line-height:1.6">
<p>${esc(intro)}</p><p>${esc(body)}</p>${note ? `<p style="background:#FAF7F2;border-left:4px solid #F57853;padding:10px 14px">${esc(note)}</p>` : ""}<p>${esc(next)}</p>
<p style="margin:24px 0 8px;font-size:22px;color:#C93420;font-weight:bold">Total : ${esc(formatEUR(totalCents))}</p>
<p style="font-size:12px;color:#75452D">📎 Devis-${esc(q.reference)}-KEMATCH-EVENT.pdf</p></td></tr>
<tr><td style="padding:16px 32px 28px;font-size:12px;color:#75452D;border-top:1px solid #F5C5A6">KEMATCH EVENT — Traiteur événementiel en Belgique · Instagram @kematchevent · TikTok @royalcake_eventbykmc</td></tr>
<tr><td style="background:#C93420;height:6px"></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
