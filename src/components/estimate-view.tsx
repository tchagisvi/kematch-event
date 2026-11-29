"use client";

import { PRICING, type Estimate, type QuoteLine } from "@/lib/estimate";
import { formatEUR } from "@/lib/money";
import { useLang } from "./lang-provider";

/** Automatic, detailed estimate of a quote request (customer view). */
export function EstimateView({ estimate, compact = false }: { estimate: Estimate; compact?: boolean }) {
  const { lang, t } = useLang();
  if (!estimate.lines.length || estimate.totalCents === 0) {
    return <p className="rounded-2xl border border-dashed border-copper/40 p-4 text-sm text-brown/70">{t("est.empty")}</p>;
  }
  return (
    <div className="rounded-2xl border border-coral/40 bg-coral/5 p-4 sm:p-5" data-testid="quote-estimate">
      <p className="font-serif text-xl text-terracotta">{t("est.title")}</p>
      <table className="mt-3 w-full text-sm">
        <caption className="sr-only">{t("est.title")}</caption>
        <tbody>
          {estimate.lines.map((l) => (
            <tr key={l.id} className="border-b border-copper/15 last:border-0 align-top">
              <th scope="row" className="py-2 pr-3 text-left font-normal">
                {l.labelKey ? t(l.labelKey, l.labelVars) : l.label}
                {!compact && (l.included ? (
                  <span className="block text-xs text-brown/60">{t("est.included")}</span>
                ) : l.detail && lang === "fr" ? (
                  <span className="block text-xs text-brown/60">{l.detail}</span>
                ) : null)}
              </th>
              <td className="py-2 text-right tabular-nums">{l.included ? "—" : formatEUR(l.amountCents, lang)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-copper/30">
            <th scope="row" className="pt-3 text-left font-semibold">{t("est.total")}</th>
            <td className="pt-3 text-right text-lg font-semibold tabular-nums text-terracotta">{formatEUR(estimate.totalCents, lang)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="mt-2 text-xs text-brown/70">
        {t("est.range", { low: formatEUR(estimate.lowCents, lang), high: formatEUR(estimate.highCents, lang) })} ·{" "}
        {t("est.deposit", { p: PRICING.depositPercent, amount: formatEUR(estimate.depositCents, lang) })}
      </p>
      <p className="mt-1 text-xs text-brown/60">{t("est.disclaimer")}</p>
    </div>
  );
}

/** Final quote written by KEMATCH (customer view on the tracking page). */
export function FinalQuoteView({ lines, totalCents }: { lines: QuoteLine[]; totalCents: number }) {
  const { lang, t } = useLang();
  return (
    <div className="rounded-2xl border border-copper/30 bg-card p-4 sm:p-5">
      <p className="font-serif text-xl text-terracotta">{t("est.finalTitle")}</p>
      <table className="mt-3 w-full text-sm">
        <caption className="sr-only">{t("est.finalTitle")}</caption>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className="border-b border-copper/15 last:border-0 align-top">
              <th scope="row" className="py-2 pr-3 text-left font-normal">
                {l.label}
                {l.detail && <span className="block text-xs text-brown/60">{l.detail}</span>}
              </th>
              <td className="py-2 text-right tabular-nums">{formatEUR(l.amountCents, lang)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-copper/30">
            <th scope="row" className="pt-3 text-left font-semibold">{t("est.finalTotal")}</th>
            <td className="pt-3 text-right text-lg font-semibold tabular-nums text-terracotta">{formatEUR(totalCents, lang)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
