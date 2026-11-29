"use client";

import { useEffect, useState } from "react";
import { getProduct } from "@/lib/catalogue";
import { formatEUR } from "@/lib/money";
import {
  EVENT_TYPES,
  MIN_DAYS_AHEAD,
  isoDatePlusDays,
  makeQuoteSchema,
  toFieldErrors,
  type FieldErrors,
} from "@/lib/quote";
import { useCart } from "./cart-provider";
import { CartView } from "./cart-view";
import { useLang } from "./lang-provider";

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  eventType: "",
  eventDate: "",
  guests: "",
  location: "",
  message: "",
};
type FormState = typeof EMPTY;

interface Success {
  reference: string;
  totalCents: number;
  form: FormState;
}

export function QuoteForm() {
  const { lang, t } = useLang();
  const { lines, clear } = useCart();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState<Success | null>(null);
  const [minDate, setMinDate] = useState<string>();

  // Computed after hydration: the page itself is prerendered.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only date
    setMinDate(isoDatePlusDays(new Date(), MIN_DAYS_AHEAD));
  }, []);

  const set = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { ...form, items: lines };
    // 1) Same schema as the server, for instant feedback.
    const local = makeQuoteSchema(new Date()).safeParse(payload);
    if (!local.success) {
      setErrors(toFieldErrors(local.error));
      return;
    }
    // 2) The server validates again and computes the authoritative total.
    setSending(true);
    setErrors({});
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) {
        setSuccess({ reference: json.reference, totalCents: json.totalCents, form });
      } else {
        setErrors(json.errors ?? { items: "err.generic" });
      }
    } catch {
      setErrors({ items: "err.generic" });
    } finally {
      setSending(false);
    }
  }

  if (success) {
    const total = formatEUR(success.totalCents, lang);
    const body = [
      `${t("quote.title")} ${success.reference}`,
      `${t("quote.name")}: ${success.form.name}`,
      `${t("quote.email")}: ${success.form.email}`,
      `${t("quote.phone")}: ${success.form.phone}`,
      `${t("quote.eventType")}: ${t(`event.${success.form.eventType as (typeof EVENT_TYPES)[number]}`)}`,
      `${t("quote.eventDate")}: ${success.form.eventDate}`,
      `${t("quote.guests")}: ${success.form.guests}`,
      `${t("quote.location")}: ${success.form.location}`,
      "",
      `${t("quote.selection")}:`,
      ...lines.map((l) => `- ${getProduct(l.productId)?.name[lang]} Ã— ${l.qty}`),
      `${t("cart.total")}: ${total}`,
      "",
      success.form.message,
    ].join("\n");
    const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      `KEMATCH EVENT â€” ${success.reference}`,
    )}&body=${encodeURIComponent(body)}`;

    return (
      <div role="status" className="rounded-2xl border border-copper/30 bg-white p-8 text-center">
        <p className="text-5xl" aria-hidden="true">ðŸŽ‰</p>
        <h2 className="mt-4 font-serif text-3xl text-terracotta">{t("quote.successTitle")}</h2>
        <p className="mt-3" data-testid="quote-success">
          {t("quote.successText", { ref: success.reference, total })}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={mailto}
            className="rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral"
          >
            {t("quote.sendEmail")}
          </a>
          <button
            onClick={() => {
              clear();
              setForm(EMPTY);
              setSuccess(null);
            }}
            className="rounded-full border border-terracotta px-6 py-3 font-medium text-terracotta"
          >
            {t("quote.newRequest")}
          </button>
        </div>
      </div>
    );
  }

  const field = "mt-1 w-full rounded-lg border border-copper/40 bg-white px-3 py-2 focus:border-terracotta focus:outline-none";
  const err = (name: keyof FieldErrors) =>
    errors[name] ? (
      <p id={`${name}-error`} className="mt-1 text-sm text-terracotta">
        {t(errors[name]!)}
      </p>
    ) : null;
  const aria = (name: keyof FieldErrors) => ({
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <h2 className="mb-3 font-serif text-2xl">{t("quote.selection")}</h2>
        <CartView readOnly />
        {err("items")}
      </div>

      <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-2xl border border-copper/20 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            {t("quote.name")}
            <input className={field} value={form.name} onChange={set("name")} autoComplete="name" {...aria("name")} />
            {err("name")}
          </label>
          <label className="block text-sm font-medium">
            {t("quote.email")}
            <input type="email" className={field} value={form.email} onChange={set("email")} autoComplete="email" {...aria("email")} />
            {err("email")}
          </label>
          <label className="block text-sm font-medium">
            {t("quote.phone")}
            <input type="tel" className={field} value={form.phone} onChange={set("phone")} autoComplete="tel" {...aria("phone")} />
            {err("phone")}
          </label>
          <label className="block text-sm font-medium">
            {t("quote.eventType")}
            <select className={field} value={form.eventType} onChange={set("eventType")} {...aria("eventType")}>
              <option value="">â€”</option>
              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(`event.${type}`)}
                </option>
              ))}
            </select>
            {err("eventType")}
          </label>
          <label className="block text-sm font-medium">
            {t("quote.eventDate")}
            <input type="date" min={minDate} className={field} value={form.eventDate} onChange={set("eventDate")} {...aria("eventDate")} />
            {err("eventDate")}
          </label>
          <label className="block text-sm font-medium">
            {t("quote.guests")}
            <input type="number" min={10} max={500} className={field} value={form.guests} onChange={set("guests")} {...aria("guests")} />
            {err("guests")}
          </label>
        </div>
        <label className="block text-sm font-medium">
          {t("quote.location")}
          <input className={field} value={form.location} onChange={set("location")} {...aria("location")} />
          {err("location")}
        </label>
        <label className="block text-sm font-medium">
          {t("quote.message")}
          <textarea rows={4} className={field} value={form.message} onChange={set("message")} {...aria("message")} />
          {err("message")}
        </label>
        <button
          type="submit"
          disabled={sending || lines.length === 0}
          className="w-full rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? t("quote.sending") : t("quote.submit")}
        </button>
      </form>
    </div>
  );
}
