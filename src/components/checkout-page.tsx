"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MIN_ORDER_CENTS, ZONES, ZONE_RULES, computeTotals, leadTimeDays, type Zone } from "@/lib/checkout";
import { formatEUR } from "@/lib/money";
import { whatsappUrl } from "@/lib/notify";
import { TIME_SLOTS } from "@/lib/order";
import { isoDatePlusDays, type FieldErrors } from "@/lib/validation";
import { CartLines } from "./cart-lines";
import { useCart } from "./cart-provider";
import { EmailOptions } from "./email-options";
import { useLang } from "./lang-provider";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

export function CheckoutPage() {
  const { lang, t } = useLang();
  const { lines, loaded, clear } = useCart();
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });
  const [zone, setZone] = useState<Zone>("pickup");
  const [address, setAddress] = useState({ street: "", postalCode: "", city: "" });
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<(typeof TIME_SLOTS)[number]>("afternoon");
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [notes, setNotes] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ reference: string; totalCents: number; summary: string } | null>(null);
  const [today, setToday] = useState<Date>();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only date
    setToday(new Date());
  }, []);

  const totals = useMemo(() => computeTotals(lines, zone, promoCode), [lines, zone, promoCode]);
  const minDate = today ? isoDatePlusDays(today, leadTimeDays(lines)) : undefined;
  const field = "mt-1 w-full rounded-lg border border-copper/40 bg-card px-3 py-2 focus:border-terracotta focus:outline-none";
  const err = (name: string) => (errors[name] ? <p className="mt-1 text-sm text-terracotta">{t(errors[name])}</p> : null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setErrors({});
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer, zone, address, date, slot, promoCode, notes, acceptTerms, lines }),
      });
      const json = await res.json();
      if (res.ok) {
        setDone({ reference: json.order.reference, totalCents: json.order.totals.totalCents, summary: json.summary });
        clear();
      } else {
        setErrors(json.errors ?? { form: "err.generic" });
      }
    } catch {
      setErrors({ form: "err.generic" });
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16">
        <div role="status" className="rounded-3xl border border-copper/30 bg-card p-10 text-center shadow-sm">
          <p className="text-6xl" aria-hidden="true">🥂</p>
          <h1 className="mt-4 font-serif text-3xl text-terracotta">{t("checkout.successTitle")}</h1>
          <p className="mt-3 text-lg" data-testid="order-success">
            {t("checkout.successText", { ref: done.reference, total: formatEUR(done.totalCents, lang) })}
          </p>
          <p className="mt-4 text-sm text-brown/70">{t("checkout.payNotice")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/suivi?ref=${done.reference}`} className="rounded-full bg-terracotta px-6 py-3 font-medium text-white">{t("checkout.track")}</Link>
            <a href={whatsappUrl(WHATSAPP, done.summary)} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#25D366] px-6 py-3 font-medium text-white">
              💬 {t("quote.whatsapp")}
            </a>
          </div>
          <EmailOptions subject={`KEMATCH EVENT — ${done.reference}`} body={done.summary} />
        </div>
      </section>
    );
  }

  if (loaded && lines.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p>{t("cart.empty")}</p>
        <Link href="/boutique" className="mt-4 inline-block text-terracotta underline">{t("cart.browse")}</Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="mb-8 font-serif text-5xl text-terracotta">{t("checkout.title")}</h1>
      <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <fieldset className="rounded-3xl border border-copper/20 bg-card p-6">
            <legend className="px-2 font-serif text-xl">{t("checkout.contact")}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">{t("quote.name")}<input className={field} autoComplete="name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />{err("customer.name")}</label>
              <label className="text-sm font-medium">{t("quote.email")}<input type="email" className={field} autoComplete="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />{err("customer.email")}</label>
              <label className="text-sm font-medium">{t("quote.phone")}<input type="tel" className={field} autoComplete="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />{err("customer.phone")}</label>
            </div>
          </fieldset>

          <fieldset className="rounded-3xl border border-copper/20 bg-card p-6">
            <legend className="px-2 font-serif text-xl">{t("checkout.fulfillment")}</legend>
            <div className="grid gap-2">
              {ZONES.map((z) => {
                const rule = ZONE_RULES[z];
                return (
                  <label key={z} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${zone === z ? "border-coral bg-coral/10" : "border-copper/20"}`}>
                    <span className="flex items-center gap-2">
                      <input type="radio" name="zone" className="accent-terracotta" checked={zone === z} onChange={() => setZone(z)} />
                      {t(`zone.${z}`)}
                    </span>
                    <span className="text-right text-xs text-brown/70">
                      {rule.feeCents ? formatEUR(rule.feeCents, lang) : ""}
                      {rule.freeFromCents ? <><br />{t("checkout.freeFrom", { amount: formatEUR(rule.freeFromCents, lang) })}</> : null}
                    </span>
                  </label>
                );
              })}
            </div>
            {zone !== "pickup" && (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="text-sm font-medium sm:col-span-3">{t("checkout.street")}<input className={field} autoComplete="street-address" value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} />{err("address.street")}</label>
                <label className="text-sm font-medium">{t("checkout.postalCode")}<input className={field} inputMode="numeric" autoComplete="postal-code" value={address.postalCode} onChange={(e) => setAddress({ ...address, postalCode: e.target.value })} />{err("address.postalCode")}</label>
                <label className="text-sm font-medium sm:col-span-2">{t("checkout.city")}<input className={field} autoComplete="address-level2" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />{err("address.city")}</label>
              </div>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">
                {t("checkout.date")}
                <input type="date" min={minDate} className={field} value={date} onChange={(e) => setDate(e.target.value)} />
                {minDate && <span className="mt-1 block text-xs text-brown/60">{t("checkout.earliest", { date: minDate })}</span>}
                {err("date")}
              </label>
              <label className="text-sm font-medium">
                {t("checkout.slot")}
                <select className={field} value={slot} onChange={(e) => setSlot(e.target.value as (typeof TIME_SLOTS)[number])}>
                  {TIME_SLOTS.map((s) => <option key={s} value={s}>{t(`slot.${s}`)}</option>)}
                </select>
              </label>
            </div>
            <label className="mt-4 block text-sm font-medium">
              {t("checkout.notes")}
              <textarea rows={3} maxLength={1000} className={field} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
          </fieldset>
        </div>

        <aside className="h-fit space-y-4 rounded-3xl border border-copper/20 bg-card p-6 shadow-sm lg:sticky lg:top-24">
          <p className="font-serif text-2xl text-terracotta">{t("checkout.summary")}</p>
          <div className="max-h-72 overflow-auto"><CartLines readOnly /></div>
          <div className="flex gap-2">
            <label className="flex-1 text-sm">
              <span className="sr-only">{t("checkout.promo")}</span>
              <input placeholder={t("checkout.promo")} className="w-full rounded-full border border-copper/40 px-4 py-2 uppercase" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
            </label>
            <button type="button" onClick={() => setPromoCode(promoInput.trim())} className="rounded-full border border-terracotta px-4 py-2 text-sm text-terracotta">{t("checkout.promoApply")}</button>
          </div>
          {promoCode && (totals.promoError ? <p className="text-sm text-terracotta">{t(totals.promoError)}</p> : <p className="text-sm text-green-700">✓ {t("checkout.promoOk")} : {promoCode.toUpperCase()}</p>)}
          {err("promoCode")}
          <dl className="space-y-1 border-t border-copper/15 pt-3 text-sm">
            <div className="flex justify-between"><dt>{t("checkout.subtotal")}</dt><dd>{formatEUR(totals.subtotalCents, lang)}</dd></div>
            {totals.discountCents > 0 && <div className="flex justify-between text-terracotta"><dt>{t("checkout.discount")}</dt><dd>−{formatEUR(totals.discountCents, lang)}</dd></div>}
            <div className="flex justify-between"><dt>{t("checkout.delivery")}</dt><dd>{formatEUR(totals.deliveryCents, lang)}</dd></div>
            <div className="flex justify-between pt-2 text-xl font-semibold"><dt>{t("checkout.total")}</dt><dd className="text-terracotta" data-testid="checkout-total">{formatEUR(totals.totalCents, lang)}</dd></div>
          </dl>
          {totals.subtotalCents < MIN_ORDER_CENTS && <p className="text-sm text-terracotta">{t("checkout.minOrder", { amount: formatEUR(MIN_ORDER_CENTS, lang) })}</p>}
          <p className="rounded-xl bg-peach/30 p-3 text-xs text-brown/80">{t("checkout.payNotice")}</p>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 accent-terracotta" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
            <span>{t("checkout.terms")} (<Link href="/infos/cgv" className="underline" target="_blank">CGV</Link>)</span>
          </label>
          {err("acceptTerms")}
          {err("lines")}
          {err("form")}
          <button type="submit" disabled={sending} className="w-full rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral disabled:opacity-50">
            {sending ? t("checkout.sending") : t("checkout.submit")}
          </button>
        </aside>
      </form>
    </section>
  );
}
