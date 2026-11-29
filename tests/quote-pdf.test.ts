import { writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as adminPdf, POST as customerPdf } from "@/app/api/quotes/pdf/route";
import { POST as postQuote } from "@/app/api/quotes/route";
import { PATCH as adminPatch } from "@/app/api/admin/data/route";
import { createSessionToken } from "@/lib/auth";
import { processQuote, type QuoteRecord } from "@/lib/quote";
import { buildQuotePdf, eurPdf, pdfText, quotePdfLines } from "@/lib/quote-pdf";
import { createMemoryStore, setStore } from "@/lib/store";
import { isoDatePlusDays } from "@/lib/validation";
import { validQuote } from "./fixtures";

const quote = (): QuoteRecord => {
  const r = processQuote(validQuote, new Date("2026-11-29T12:00:00Z"));
  if (!r.ok) throw new Error("fixture");
  return r.quote;
};

describe("quote PDF helpers", () => {
  it("formats euros with plain spaces (PDF standard fonts)", () => {
    expect(eurPdf(385900)).toBe("3 859,00 €");
    expect(eurPdf(5)).toBe("0,05 €");
  });

  it("removes characters the PDF fonts cannot encode but keeps French accents and €", () => {
    expect(pdfText("Gâteau « été » — 12 € 中文")).toBe("Gâteau « été » — 12 € ");
  });

  it("uses the admin's final lines when they exist, otherwise the estimate", () => {
    const q = quote();
    expect(quotePdfLines(q).isEstimate).toBe(true);
    const final = { ...q, quoteLines: [{ label: "Main d'œuvre", amountCents: 30000 }], quotedCents: 30000 };
    expect(quotePdfLines(final)).toEqual({ isEstimate: false, lines: [{ label: "Main d'œuvre", detail: undefined, amountCents: 30000 }] });
  });
});

describe("buildQuotePdf", () => {
  it("produces a valid A4 PDF, with extra pages for long quotes", async () => {
    const q = { ...quote(), status: "accepted" as const, quoteLines: Array.from({ length: 30 }, (_, i) => ({ label: `Prestation ${i + 1}`, detail: "détail de la prestation", amountCents: 10000 })), quotedCents: 300000 };
    const bytes = await buildQuotePdf(q, { email: "contact@example.com", whatsapp: "32470000000" });
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(2);
    expect(Math.round(doc.getPage(0).getWidth())).toBe(595);
    if (process.env.KME_PDF_OUT) writeFileSync(process.env.KME_PDF_OUT, bytes);
  });

  it("writes a one-page sample when asked (visual check)", async () => {
    const q = {
      ...quote(),
      status: "quoted" as const,
      adminNote: "Merci pour votre confiance ! Nous restons disponibles pour adapter le menu.",
      quoteLines: [
        { label: "Formule KEMATCH Prestige", detail: "120 invités × 42,00 €", amountCents: 504000 },
        { label: "Gâteau de mariage", detail: "120 parts, 4 étages, pâte à sucre, fleurs", amountCents: 98000 },
        { label: "Bar à mocktails Signature", detail: "Inclus dans la formule — 3 recettes", amountCents: 0 },
        { label: "Main d'œuvre", detail: "4 serveurs × 6 h", amountCents: 72000 },
        { label: "Livraison et logistique", detail: "Bruxelles", amountCents: 7500 },
      ],
      quotedCents: 681500,
    };
    const bytes = await buildQuotePdf(q, { email: "contact@kematch-event.be", whatsapp: "32476921049" });
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
    if (process.env.KME_PDF_SAMPLE) writeFileSync(process.env.KME_PDF_SAMPLE, bytes);
  });
});

describe("PDF API", () => {
  beforeEach(() => {
    setStore(createMemoryStore());
    vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
  });
  const req = (body: unknown, headers: Record<string, string> = {}) =>
    new Request("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": Math.random().toString(), ...headers }, body: JSON.stringify(body) });

  it("admin can always preview; the customer only once the quote is sent, with the right email", async () => {
    const { reference } = await (await postQuote(req({ ...validQuote, eventDate: isoDatePlusDays(new Date(), 60) }))).json();
    const cookie = { cookie: `kme_admin=${createSessionToken()}` };

    expect((await adminPdf(new Request(`http://localhost/api/quotes/pdf?ref=${reference}`))).status).toBe(401);
    const preview = await adminPdf(new Request(`http://localhost/api/quotes/pdf?ref=${reference}`, { headers: cookie }));
    expect(preview.headers.get("content-type")).toBe("application/pdf");

    expect((await customerPdf(req({ reference, email: "awa@example.com" }))).status).toBe(409); // not sent yet
    await adminPatch(req({ type: "quote", reference, status: "quoted", lines: [{ label: "Formule", amountCents: 100000 }] }, cookie));
    const ok = await customerPdf(req({ reference, email: "AWA@example.com" }));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-disposition")).toContain(`Devis-${reference}-KEMATCH-EVENT.pdf`);
    expect((await customerPdf(req({ reference, email: "other@example.com" }))).status).toBe(404);
  });
});
