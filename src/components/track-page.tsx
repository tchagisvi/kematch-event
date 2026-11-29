"use client";

import { useEffect, useState } from "react";
import type { LineSnapshot, Totals } from "@/lib/checkout";
import { formatEUR } from "@/lib/money";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order";
import type { MessageKey } from "@/lib/i18n";
import { useLang } from "./lang-provider";

interface PublicOrder {
  reference: string;
  status: OrderStatus;
  date: string;
  lines: LineSnapshot[];
  totals: Totals;
}

const FLOW: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "delivered", "completed"];

export function TrackPage() {
  const { lang, t } = useLang();
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from the URL once
    if (ref) setReference(ref);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    const res = await fetch("/api/orders/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, email }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) setOrder(json.order);
    else setError((json.error as MessageKey) ?? "err.generic");
  };

  const current = order ? FLOW.indexOf(order.status) : -1;
  const field = "mt-1 w-full rounded-lg border border-copper/40 bg-white px-3 py-2";

  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-5xl text-terracotta">{t("track.title")}</h1>
      <p className="mt-2 text-brown/75">{t("track.intro")}</p>
      <form onSubmit={submit} className="mt-8 grid gap-4 rounded-3xl border border-copper/20 bg-white p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-sm font-medium">{t("track.reference")}<input className={field} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="KMO-XXXXXX" /></label>
        <label className="text-sm font-medium">{t("track.email")}<input type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="rounded-full bg-terracotta px-6 py-3 font-medium text-white">{t("track.submit")}</button>
      </form>
      {error && <p className="mt-4 text-terracotta" role="alert">{t(error)}</p>}
      {order && (
        <div className="mt-8 rounded-3xl border border-copper/20 bg-white p-6" data-testid="track-result">
          <p className="font-serif text-2xl">{order.reference}</p>
          <p className="mt-1 text-sm text-brown/70">{t("track.date")} : {order.date}</p>
          {order.status === "cancelled" ? (
            <p className="mt-4 font-semibold text-terracotta">{t("status.cancelled")}</p>
          ) : (
            <ol className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {FLOW.map((s, i) => (
                <li key={s} className="text-center text-xs">
                  <span className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full ${i <= current ? "bg-terracotta text-white" : "bg-peach/40"}`}>{i <= current ? "✓" : i + 1}</span>
                  <span className={`mt-1 block ${i === current ? "font-semibold text-terracotta" : ""}`}>{t(`status.${s}`)}</span>
                </li>
              ))}
            </ol>
          )}
          <ul className="mt-6 space-y-1 border-t border-copper/15 pt-4 text-sm">
            {order.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-2"><span>{l.label} × {l.qty}</span><span>{formatEUR(l.totalCents, lang)}</span></li>
            ))}
            <li className="flex justify-between pt-2 font-semibold"><span>{t("checkout.total")}</span><span>{formatEUR(order.totals.totalCents, lang)}</span></li>
          </ul>
          <p className="sr-only">{ORDER_STATUSES.join(",")}</p>
        </div>
      )}
    </section>
  );
}
