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
