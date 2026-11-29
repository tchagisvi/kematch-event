import { formatEUR } from "./money";
import type { OrderRecord } from "./order";
import type { QuoteRecord } from "./quote";

/** wa.me link; without a number WhatsApp lets the user pick the contact. */
export function whatsappUrl(number: string | undefined, text: string): string {
  const digits = (number ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function quoteSummary(q: QuoteRecord): string {
  return [
    `Demande de devis ${q.reference}`,
    `Nom : ${q.contact.name}`,
    `E-mail : ${q.contact.email}`,
    q.contact.phone ? `Téléphone : ${q.contact.phone}` : "",
    `Événement : ${q.eventType} — ${q.eventDate} — ${q.guests} invités — ${q.location}`,
    `Budget : ${q.budget}`,
    q.packageId ? `Formule : ${q.packageId}` : "",
    q.services.length ? `Services : ${q.services.join(", ")}` : "",
    q.theme ? `Thème : ${q.theme}` : "",
    q.colors ? `Couleurs : ${q.colors}` : "",
    q.cake
      ? `Gâteau : ${q.cake.type}, ${q.cake.servings} parts, ${q.cake.tiers} étage(s), ${q.cake.flavors.join("/")}, ${q.cake.frosting}, style ${q.cake.style}${q.cake.inscription ? `, « ${q.cake.inscription} »` : ""}`
      : "",
    ...q.items.map((l) => `- ${l.label} × ${l.qty}`),
    q.estimatedCents ? `Estimation catalogue : ${formatEUR(q.estimatedCents)}` : "",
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
      ? `Retrait le ${o.date} (${o.slot})`
      : `Livraison le ${o.date} (${o.slot}) : ${o.address.street}, ${o.address.postalCode} ${o.address.city}`,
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
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  if (!apiKey || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || "KEMATCH EVENT <onboarding@resend.dev>",
        to: [to],
        subject,
        text,
        reply_to: replyTo,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
