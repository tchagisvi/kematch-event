import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import { PRICING } from "./estimate";
import { translate, type MessageKey } from "./i18n";
import { LOGO_PNG_BASE64 } from "./logo-png";
import type { QuoteRecord } from "./quote";

/**
 * Professional quote / pro forma PDF (A4) with the KEMATCH EVENT logo in the header, as a watermark
 * and in the footer, a detailed price table, totals, deposit and conditions. Generated with pdf-lib
 * (pure JavaScript: works on Vercel and in Docker). Text is French (the business language).
 */

const A4 = { w: 595.28, h: 841.89 };
const M = 42; // page margin
const C = {
  terracotta: rgb(0.788, 0.204, 0.125),
  coral: rgb(0.961, 0.471, 0.325),
  copper: rgb(0.757, 0.541, 0.314),
  brown: rgb(0.459, 0.271, 0.176),
  ivory: rgb(0.98, 0.969, 0.949),
  peach: rgb(0.961, 0.773, 0.651),
  line: rgb(0.89, 0.84, 0.79),
  text: rgb(0.2, 0.15, 0.12),
  muted: rgb(0.45, 0.4, 0.37),
  white: rgb(1, 1, 1),
  green: rgb(0.13, 0.55, 0.3),
};

export interface PdfLine {
  label: string;
  detail?: string;
  amountCents: number;
  included?: boolean;
}

export interface QuotePdfOptions {
  /** Contact shown in the footer (from NEXT_PUBLIC_* variables). */
  email?: string;
  whatsapp?: string;
  now?: Date;
}

const fr = (key: MessageKey, vars?: Record<string, string | number>) => translate("fr", key, vars);

/** Standard PDF fonts use WinAnsi: replace characters it cannot encode. */
export function pdfText(s: string): string {
  return s
    .replace(/[   ]/g, " ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[^\x20-\x7E -ÿŒœ€–—×•]/g, "");
}

/** 1234567 → "12 345,67 €" (plain spaces, WinAnsi-safe). */
export function eurPdf(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const units = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${neg ? "-" : ""}${units},${String(abs % 100).padStart(2, "0")} €`;
}

function dateFr(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = pdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) current = next;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

/** Lines of the document: the final quote written by KEMATCH, otherwise the automatic estimate. */
export function quotePdfLines(q: QuoteRecord): { lines: PdfLine[]; isEstimate: boolean } {
  if (q.quoteLines?.length) {
    return { lines: q.quoteLines.map((l) => ({ label: l.label, detail: l.detail, amountCents: l.amountCents })), isEstimate: false };
  }
  return {
    lines: (q.estimate?.lines ?? []).map((l) => ({
      label: l.labelKey ? fr(l.labelKey, l.labelVars) : (l.label ?? ""),
      detail: l.included ? "Inclus dans la formule" : l.detail,
      amountCents: l.amountCents,
      included: l.included,
    })),
    isEstimate: true,
  };
}

export async function buildQuotePdf(q: QuoteRecord, opts: QuotePdfOptions = {}): Promise<Uint8Array> {
  const now = opts.now ?? new Date();
  const doc = await PDFDocument.create();
  doc.setTitle(`Devis ${q.reference} — KEMATCH EVENT`);
  doc.setAuthor("KEMATCH EVENT");
  doc.setSubject("Devis / pro forma");
  doc.setCreator("kematch-event");
  doc.setCreationDate(now);

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const serif = await doc.embedFont(StandardFonts.TimesRomanBold);
  const logo = await doc.embedPng(Buffer.from(LOGO_PNG_BASE64, "base64"));

  const { lines, isEstimate } = quotePdfLines(q);
  const total = q.quoteLines?.length && q.quotedCents !== undefined ? q.quotedCents : lines.reduce((s, l) => s + l.amountCents, 0);
  const deposit = Math.round((total * PRICING.depositPercent) / 100);
  const title = isEstimate ? "ESTIMATION" : q.status === "accepted" ? "DEVIS ACCEPTÉ" : "DEVIS / PRO FORMA";
  const validUntil = new Date(now.getTime() + 30 * 864e5).toISOString();

  const pages: PDFPage[] = [];
  const newPage = () => {
    const page = doc.addPage([A4.w, A4.h]);
    pages.push(page);
    drawBackground(page, logo);
    return page;
  };

  let page = newPage();
  let y = drawHeader(page, { font, bold, serif, logo }, { title, reference: q.reference, date: dateFr(now.toISOString()), validUntil: dateFr(validUntil) });

  // Customer & event boxes
  const boxW = (A4.w - 2 * M - 14) / 2;
  const boxH = 92;
  const client = [q.contact.name, q.contact.email, q.contact.phone || ""].filter(Boolean);
  const event = [
    `${fr(`eventType.${q.eventType}`)} — ${dateFr(q.eventDate)}`,
    `${q.guests} invités — ${q.location}`,
    q.packageId ? `Formule : ${fr(`package.${q.packageId}`)}` : `Budget indiqué : ${fr(`budget.${q.budget}`)}`,
    q.theme || q.colors ? `Thème : ${[q.theme, q.colors].filter(Boolean).join(" — ")}` : "",
  ].filter(Boolean);
  drawBox(page, { font, bold }, M, y, boxW, boxH, "CLIENT", client);
  drawBox(page, { font, bold }, M + boxW + 14, y, boxW, boxH, "ÉVÉNEMENT", event);
  y -= boxH + 22;

  // Table
  const col = { label: M + 10, detail: M + 200, amount: A4.w - M - 10 };
  const detailW = col.amount - 90 - col.detail;
  const drawTableHeader = () => {
    page.drawRectangle({ x: M, y: y - 22, width: A4.w - 2 * M, height: 22, color: C.terracotta });
    page.drawText("PRESTATION", { x: col.label, y: y - 15, size: 9, font: bold, color: C.white });
    page.drawText("DÉTAIL", { x: col.detail, y: y - 15, size: 9, font: bold, color: C.white });
    const h = "MONTANT TTC";
    page.drawText(h, { x: col.amount - bold.widthOfTextAtSize(h, 9), y: y - 15, size: 9, font: bold, color: C.white });
    y -= 22;
  };
  drawTableHeader();

  lines.forEach((l, i) => {
    const labelLines = wrap(l.label, bold, 10, col.detail - col.label - 10);
    const detailLines = l.detail ? wrap(l.detail, font, 8.5, detailW) : [];
    const rowH = Math.max(labelLines.length * 13, detailLines.length * 11) + 12;
    if (y - rowH < 190) {
      drawFooter(page, { font, bold, logo }, opts);
      page = newPage();
      y = drawHeader(page, { font, bold, serif, logo }, { title, reference: q.reference, date: dateFr(now.toISOString()), validUntil: dateFr(validUntil) });
      drawTableHeader();
    }
    if (i % 2 === 0) page.drawRectangle({ x: M, y: y - rowH, width: A4.w - 2 * M, height: rowH, color: C.ivory, opacity: 0.85 });
    labelLines.forEach((t, k) => page.drawText(t, { x: col.label, y: y - 15 - k * 13, size: 10, font: bold, color: C.text }));
    detailLines.forEach((t, k) => page.drawText(t, { x: col.detail, y: y - 15 - k * 11, size: 8.5, font, color: C.muted }));
    const included = l.included || l.amountCents === 0;
    const amount = included ? "Inclus" : eurPdf(l.amountCents);
    page.drawText(amount, { x: col.amount - (included ? font : bold).widthOfTextAtSize(amount, 10), y: y - 15, size: 10, font: included ? font : bold, color: included ? C.muted : C.text });
    page.drawLine({ start: { x: M, y: y - rowH }, end: { x: A4.w - M, y: y - rowH }, thickness: 0.5, color: C.line });
    y -= rowH;
  });

  // Totals
  if (y < 230) {
    drawFooter(page, { font, bold, logo }, opts);
    page = newPage();
    y = drawHeader(page, { font, bold, serif, logo }, { title, reference: q.reference, date: dateFr(now.toISOString()), validUntil: dateFr(validUntil) });
  }
  y -= 14;
  const tx = A4.w - M - 230;
  const totals: [string, string, boolean][] = [
    ["Total TTC (TVA comprise)", eurPdf(total), true],
    [`Acompte à la réservation (${PRICING.depositPercent} %)`, eurPdf(deposit), false],
    ["Solde à régler avant l'événement", eurPdf(total - deposit), false],
  ];
  page.drawRectangle({ x: tx, y: y - 26, width: 230, height: 26, color: C.terracotta });
  totals.forEach(([label, value, main], i) => {
    const ty = y - 17 - i * 22;
    const f = main ? bold : font;
    const color = main ? C.white : C.text;
    page.drawText(label, { x: tx + 10, y: ty, size: main ? 10.5 : 9.5, font: f, color });
    page.drawText(value, { x: tx + 220 - f.widthOfTextAtSize(value, main ? 12 : 10), y: ty, size: main ? 12 : 10, font: f, color });
  });
  // "Accepted" stamp in the free space left of the totals.
  if (q.status === "accepted") drawStamp(page, bold, M + 20, y - 52);
  y -= 26 + 2 * 22 + 18;

  // Message & conditions
  const notes: string[] = [];
  if (isEstimate) notes.push("Ce document est une estimation automatique établie à partir de votre demande. Le devis définitif vous sera confirmé par KEMATCH EVENT.");
  if (q.adminNote) notes.push(q.adminNote);
  notes.push(
    "Conditions : devis valable 30 jours. La réservation de la date est confirmée à la réception de l'acompte ; le solde est à régler au plus tard 7 jours avant l'événement. Prix en euros, TVA comprise. Allergènes : liste détaillée communiquée sur demande.",
  );
  for (const n of notes) {
    for (const t of wrap(n, font, 8.5, A4.w - 2 * M)) {
      if (y < 120) break;
      page.drawText(t, { x: M, y, size: 8.5, font, color: C.muted });
      y -= 11.5;
    }
    y -= 5;
  }

  // Signature area (final quotes only)
  if (!isEstimate && y > 150) {
    y -= 6;
    page.drawText("Bon pour accord — date et signature du client :", { x: M, y, size: 9, font: bold, color: C.brown });
    page.drawRectangle({ x: M, y: y - 52, width: 230, height: 44, borderColor: C.line, borderWidth: 0.8 });
    page.drawText("Pour KEMATCH EVENT", { x: A4.w - M - 150, y, size: 9, font: bold, color: C.brown });
    page.drawText("Moments mémorables ensemble", { x: A4.w - M - 150, y: y - 14, size: 8.5, font, color: C.copper });
  }
  drawFooter(page, { font, bold, logo }, opts);
  pages.forEach((p, i) => {
    const label = `Page ${i + 1} / ${pages.length}`;
    p.drawText(label, { x: A4.w - M - font.widthOfTextAtSize(label, 8), y: 22, size: 8, font, color: C.muted });
  });
  return doc.save();
}

function drawBackground(page: PDFPage, logo: PDFImage) {
  page.drawRectangle({ x: 0, y: 0, width: A4.w, height: A4.h, color: rgb(1, 0.996, 0.988) });
  const size = 380;
  page.drawImage(logo, { x: (A4.w - size) / 2, y: (A4.h - size) / 2 - 40, width: size, height: size, opacity: 0.07 });
}

function drawHeader(
  page: PDFPage,
  f: { font: PDFFont; bold: PDFFont; serif: PDFFont; logo: PDFImage },
  info: { title: string; reference: string; date: string; validUntil: string },
): number {
  page.drawRectangle({ x: 0, y: A4.h - 6, width: A4.w, height: 6, color: C.terracotta });
  page.drawImage(f.logo, { x: M, y: A4.h - 112, width: 84, height: 84 });
  page.drawText("KEMATCH EVENT", { x: M + 96, y: A4.h - 62, size: 22, font: f.serif, color: C.terracotta });
  page.drawText("MOMENTS MÉMORABLES ENSEMBLE", { x: M + 97, y: A4.h - 78, size: 8.5, font: f.font, color: C.copper });
  page.drawText("Traiteur événementiel — Belgique", { x: M + 97, y: A4.h - 92, size: 8.5, font: f.font, color: C.muted });

  const right = A4.w - M;
  const tw = f.bold.widthOfTextAtSize(info.title, 15);
  page.drawText(info.title, { x: right - tw, y: A4.h - 58, size: 15, font: f.bold, color: C.brown });
  const rows: [string, string][] = [
    ["N°", info.reference],
    ["Date", info.date],
    ["Valable jusqu'au", info.validUntil],
  ];
  rows.forEach(([k, v], i) => {
    const yy = A4.h - 76 - i * 13;
    const vw = f.bold.widthOfTextAtSize(v, 9);
    page.drawText(v, { x: right - vw, y: yy, size: 9, font: f.bold, color: C.text });
    page.drawText(`${k} :`, { x: right - vw - 6 - f.font.widthOfTextAtSize(`${k} :`, 9), y: yy, size: 9, font: f.font, color: C.muted });
  });
  page.drawLine({ start: { x: M, y: A4.h - 126 }, end: { x: A4.w - M, y: A4.h - 126 }, thickness: 1.2, color: C.copper });
  return A4.h - 146;
}

function drawBox(page: PDFPage, f: { font: PDFFont; bold: PDFFont }, x: number, y: number, w: number, h: number, title: string, lines: string[]) {
  page.drawRectangle({ x, y: y - h, width: w, height: h, color: C.white, borderColor: C.peach, borderWidth: 1, opacity: 0.92 });
  page.drawRectangle({ x, y: y - h, width: 4, height: h, color: C.coral });
  page.drawText(title, { x: x + 14, y: y - 18, size: 8.5, font: f.bold, color: C.copper });
  lines.slice(0, 4).forEach((l, i) => {
    const [first] = wrap(l, i === 0 ? f.bold : f.font, i === 0 ? 10.5 : 9, w - 24);
    page.drawText(first, { x: x + 14, y: y - 34 - i * 14, size: i === 0 ? 10.5 : 9, font: i === 0 ? f.bold : f.font, color: C.text });
  });
}

function drawFooter(page: PDFPage, f: { font: PDFFont; bold: PDFFont; logo: PDFImage }, opts: QuotePdfOptions) {
  page.drawLine({ start: { x: M, y: 62 }, end: { x: A4.w - M, y: 62 }, thickness: 0.8, color: C.copper });
  page.drawImage(f.logo, { x: M, y: 18, width: 38, height: 38 });
  page.drawText("KEMATCH EVENT — Moments mémorables ensemble", { x: M + 46, y: 44, size: 9, font: f.bold, color: C.terracotta });
  const contact = [
    "Bruxelles et toute la Belgique",
    opts.email,
    opts.whatsapp ? `WhatsApp +${opts.whatsapp.replace(/\D/g, "")}` : "",
    "kematch-event.vercel.app",
  ]
    .filter(Boolean)
    .join("  •  ");
  page.drawText(pdfText(contact), { x: M + 46, y: 31, size: 8, font: f.font, color: C.muted });
  page.drawText("Instagram @kematchevent  •  TikTok @royalcake_eventbykmc  •  Snapchat kematchevent", { x: M + 46, y: 20, size: 7.5, font: f.font, color: C.muted });
  page.drawRectangle({ x: 0, y: 0, width: A4.w, height: 6, color: C.terracotta });
}

function drawStamp(page: PDFPage, bold: PDFFont, x: number, y: number) {
  const text = "ACCEPTÉ";
  const w = bold.widthOfTextAtSize(text, 26);
  page.drawRectangle({ x: x - 8, y: y - 8, width: w + 16, height: 40, borderColor: C.green, borderWidth: 2, opacity: 0, borderOpacity: 0.6, rotate: degrees(8) });
  page.drawText(text, { x, y, size: 26, font: bold, color: C.green, opacity: 0.6, rotate: degrees(8) });
}
