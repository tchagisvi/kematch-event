"use client";

import { useEffect, useState } from "react";
import type { LineSnapshot, Totals } from "@/lib/checkout";
import type { MessageKey } from "@/lib/i18n";
import { formatEUR } from "@/lib/money";
import type { OrderStatus } from "@/lib/order";
import type { EventType, PackageId, QuoteStatus } from "@/lib/quote";
import { whatsappUrl } from "@/lib/notify";
import { WHATSAPP_NUMBER } from "@/lib/social";
import type { Estimate, QuoteLine } from "@/lib/estimate";
import { EstimateView, FinalQuoteView } from "./estimate-view";
import { useLang } from "./lang-provider";
import { SocialIcon } from "./social-icon";

interface PublicOrder {
  reference: string;
  status: OrderStatus;
  date: string;
  lines: LineSnapshot[];
  totals: Totals;
}

interface PublicQuote {
  reference: string;
  status: QuoteStatus;
  eventType: EventType;
  eventDate: string;
  guests: number;
  packageId?: PackageId;
  quotedCents?: number;
  quoteLines?: QuoteLine[];
  estimate?: Estimate;
}

type Result = { kind: "order"; order: PublicOrder } | { kind: "quote"; quote: PublicQuote };

const ORDER_FLOW: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "delivered", "completed"];
const QUOTE_FLOW: QuoteStatus[] = ["pending", "under_review", "quoted", "accepted"];

function Steps<T extends string>({ flow, current, label }: { flow: T[]; current: T; label: (s: T) => string }) {
  const index = flow.indexOf(current);
  return (
    <ol className={`mt-6 grid gap-3 ${flow.length > 4 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-2 sm:grid-cols-4"}`}>
      {flow.map((s, i) => (
        <li key={s} className="text-center text-xs">
          <span className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full ${i <= index ? "bg-terracotta text-white" : "bg-peach/40"}`}>
            {i <= index ? "✓" : i + 1}
          </span>
          <span className={`mt-1 block ${i === index ? "font-semibold text-terracotta" : ""}`}>{label(s)}</span>
        </li>
      ))}
    </ol>
  );
}

export function TrackPage() {
  const { lang, t } = useLang();
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from the URL once
    if (ref) setReference(ref);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    const res = await fetch("/api/orders/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, email }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) setResult(json as Result);
    else setError((json.error as MessageKey) ?? "err.generic");
  };

  const [pdfLoading, setPdfLoading] = useState(false);
  const downloadPdf = async (ref: string) => {
    setPdfLoading(true);
    try {
      const res = await fetch("/api/quotes/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: ref, email }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError((json.error as MessageKey) ?? "err.generic");
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `Devis-${ref}-KEMATCH-EVENT.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } finally {
      setPdfLoading(false);
    }
  };

  const field = "mt-1 w-full rounded-lg border border-copper/40 bg-card px-3 py-2";

  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-5xl text-terracotta">{t("track.title")}</h1>
      <p className="mt-2 text-brown/75">{t("track.intro")}</p>
      <form onSubmit={submit} className="mt-8 grid gap-4 rounded-3xl border border-copper/20 bg-card p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-sm font-medium">{t("track.reference")}<input className={field} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="KMO-… / KME-…" /></label>
        <label className="text-sm font-medium">{t("track.email")}<input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="rounded-full bg-terracotta px-6 py-3 font-medium text-white">{t("track.submit")}</button>
      </form>
      {error && <p className="mt-4 text-terracotta" role="alert">{t(error)}</p>}

      {result?.kind === "order" && (
        <div className="mt-8 rounded-3xl border border-copper/20 bg-card p-6" data-testid="track-result">
          <p className="text-xs uppercase tracking-widest text-copper">{t("track.orderTitle")}</p>
          <p className="font-serif text-2xl">{result.order.reference}</p>
          <p className="mt-1 text-sm text-brown/70">{t("track.date")} : {result.order.date}</p>
          {result.order.status === "cancelled" ? (
            <p className="mt-4 font-semibold text-terracotta">{t("status.cancelled")}</p>
          ) : (
            <Steps flow={ORDER_FLOW} current={result.order.status} label={(s) => t(`status.${s}`)} />
          )}
          <ul className="mt-6 space-y-1 border-t border-copper/15 pt-4 text-sm">
            {result.order.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-2"><span>{l.label} × {l.qty}</span><span>{formatEUR(l.totalCents, lang)}</span></li>
            ))}
            <li className="flex justify-between pt-2 font-semibold"><span>{t("checkout.total")}</span><span>{formatEUR(result.order.totals.totalCents, lang)}</span></li>
          </ul>
        </div>
      )}

      {result?.kind === "quote" && (
        <div className="mt-8 rounded-3xl border border-copper/20 bg-card p-6" data-testid="track-result">
          <p className="text-xs uppercase tracking-widest text-copper">{t("track.quoteTitle")}</p>
          <p className="font-serif text-2xl">{result.quote.reference}</p>
          <p className="mt-1 text-sm text-brown/70">
            {t(`eventType.${result.quote.eventType}`)} · {t("quote.eventDate")} : {result.quote.eventDate} · {t("quote.guests")} : {result.quote.guests}
            {result.quote.packageId && <> · {t(`package.${result.quote.packageId}`)}</>}
          </p>
          {result.quote.status === "rejected" || result.quote.status === "cancelled" ? (
            <p className="mt-4 font-semibold text-terracotta">{t(`quoteStatus.${result.quote.status}`)}</p>
          ) : (
            <Steps flow={QUOTE_FLOW} current={result.quote.status} label={(s) => t(`quoteStatus.${s}`)} />
          )}
          <div className="mt-6">
            {result.quote.quoteLines?.length && result.quote.quotedCents !== undefined ? (
              <>
                <FinalQuoteView lines={result.quote.quoteLines} totalCents={result.quote.quotedCents} />
                <button
                  onClick={() => downloadPdf(result.quote.reference)}
                  disabled={pdfLoading}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-3 text-sm font-medium text-white hover:bg-coral disabled:opacity-50"
                >
                  📄 {pdfLoading ? t("quote.sending") : t("track.downloadPdf")}
                </button>
              </>
            ) : result.quote.quotedCents !== undefined ? (
              <p className="border-t border-copper/15 pt-4 text-lg">{t("track.quotedAmount", { amount: formatEUR(result.quote.quotedCents, lang) })}</p>
            ) : result.quote.estimate ? (
              <EstimateView estimate={result.quote.estimate} />
            ) : null}
          </div>
          <p className="mt-4 text-sm text-brown/70">{t("track.quoteHelp")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={whatsappUrl(WHATSAPP_NUMBER, `${t("whatsapp.prefill")} (${result.quote.reference})`)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-medium text-white hover:brightness-95">
              <SocialIcon id="whatsapp" /> WhatsApp
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
