"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearDraft, readDraft, writeDraft, type QuoteDraft } from "@/lib/draft";
import { formatEUR } from "@/lib/money";
import { whatsappUrl } from "@/lib/notify";
import { BUDGETS, EVENT_TYPES, MIN_DAYS_AHEAD, PACKAGES, SERVICES, estimateFromQuote, makeQuoteSchema, type PackageId, type Service } from "@/lib/quote";
import type { Estimate } from "@/lib/estimate";
import { EstimateView } from "./estimate-view";
import { isoDatePlusDays, toFieldErrors, type FieldErrors } from "@/lib/validation";
import { useCart } from "./cart-provider";
import { EmailOptions } from "./email-options";
import { PackageDetails } from "./events-page";
import { useLang } from "./lang-provider";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

const STEP_FIELDS: string[][] = [
  ["eventType", "eventDate", "guests", "location", "budget"],
  ["services", "packageId", "theme", "colors", "message", "items", "cake"],
  ["contact"],
  [],
];

const EMPTY = {
  eventType: "",
  eventDate: "",
  guests: "",
  location: "",
  budget: "",
  services: [] as string[],
  packageId: "",
  theme: "",
  colors: "",
  installation: false,
  message: "",
  includeCart: true,
  contact: { name: "", email: "", phone: "" },
};

export function QuoteWizard() {
  const { lang, t } = useLang();
  const { lines, totalCents } = useCart();
  const [form, setForm] = useState(EMPTY);
  const [draft, setDraft] = useState<QuoteDraft>({});
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState<{ reference: string; summary: string; estimate?: Estimate } | null>(null);
  const [minDate, setMinDate] = useState<string>();

  // Live, detailed estimate (same function as the server).
  const estimate = estimateFromQuote({
    guests: Number(form.guests) || 0,
    packageId: (form.packageId || undefined) as PackageId | undefined,
    services: form.services as Service[],
    installation: form.installation,
    cake: draft.cake
      ? {
          type: draft.cake.type,
          servings: Number(draft.cake.servings) || 0,
          tiers: Number(draft.cake.tiers) || 1,
          frosting: draft.cake.frosting,
          style: draft.cake.style,
          flowers: Boolean(draft.cake.flowers),
        }
      : undefined,
    catalogueCents: form.includeCart ? totalCents : 0,
  });

  useEffect(() => {
    const d = readDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read browser-only state after hydration
    setDraft(d);
    if (d.packageId) setForm((f) => ({ ...f, packageId: d.packageId! }));
    if (d.cake) setForm((f) => ({ ...f, services: f.services.includes("cake") ? f.services : [...f.services, "cake"] }));
    setMinDate(isoDatePlusDays(new Date(), MIN_DAYS_AHEAD));
  }, []);

  const payload = () => ({
    contact: form.contact,
    eventType: form.eventType,
    eventDate: form.eventDate,
    guests: form.guests,
    location: form.location,
    budget: form.budget,
    services: form.services,
    packageId: form.packageId || undefined,
    theme: form.theme,
    colors: form.colors,
    installation: form.installation,
    cake: draft.cake,
    message: form.message,
    items: form.includeCart ? lines : [],
  });

  const validateStep = (upTo: number): boolean => {
    const parsed = makeQuoteSchema(new Date()).safeParse(payload());
    if (parsed.success) {
      setErrors({});
      return true;
    }
    const all = toFieldErrors(parsed.error);
    const fields = STEP_FIELDS.slice(0, upTo + 1).flat();
    const relevant = Object.fromEntries(Object.entries(all).filter(([k]) => fields.includes(k.split(".")[0])));
    setErrors(relevant);
    return Object.keys(relevant).length === 0;
  };

  const next = () => {
    if (step === 1 && !form.services.length && !form.packageId && !draft.cake && !(form.includeCart && lines.length)) {
      setErrors({ services: "err.services" });
      return;
    }
    if (validateStep(step)) setStep((s) => s + 1);
  };

  const submit = async () => {
    if (!validateStep(3)) return;
    setSending(true);
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload()),
      });
      const json = await res.json();
      if (res.ok) {
        setSuccess({ reference: json.reference, summary: json.summary, estimate: json.estimate });
        clearDraft();
      } else {
        setErrors(json.errors ?? { form: "err.generic" });
        const firstStep = STEP_FIELDS.findIndex((fields) => Object.keys(json.errors ?? {}).some((k) => fields.includes(k.split(".")[0])));
        if (firstStep >= 0) setStep(firstStep);
      }
    } catch {
      setErrors({ form: "err.generic" });
    } finally {
      setSending(false);
    }
  };

  const field = "mt-1 w-full rounded-lg border border-copper/40 bg-card px-3 py-2 focus:border-terracotta focus:outline-none";
  const err = (name: string) =>
    errors[name] ? <p id={`${name}-error`} className="mt-1 text-sm text-terracotta">{t(errors[name])}</p> : null;
  const set = (key: keyof typeof EMPTY, value: unknown) => setForm((f) => ({ ...f, [key]: value }));
  const setContact = (key: keyof typeof EMPTY.contact, value: string) => setForm((f) => ({ ...f, contact: { ...f.contact, [key]: value } }));

  if (success) {
    return (
      <div role="status" className="mx-auto max-w-2xl rounded-3xl border border-copper/30 bg-card p-10 text-center shadow-sm">
        <p className="text-6xl" aria-hidden="true">🎉</p>
        <h2 className="mt-4 font-serif text-3xl text-terracotta">{t("quote.successTitle")}</h2>
        <p className="mt-3 text-lg" data-testid="quote-success">{t("quote.successText", { ref: success.reference })}</p>
        <p className="mt-6 text-sm text-brown/70">{t("quote.successFollow")}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <a href={whatsappUrl(WHATSAPP, success.summary)} target="_blank" rel="noopener noreferrer"
            className="rounded-full bg-[#25D366] px-6 py-3 font-medium text-white hover:brightness-95">
            💬 {t("quote.whatsapp")}
          </a>
        </div>
        <EmailOptions subject={`KEMATCH EVENT — ${success.reference}`} body={success.summary} />
        {success.estimate && <div className="mt-6 text-left"><EstimateView estimate={success.estimate} /></div>}
        <button onClick={() => { setSuccess(null); setForm(EMPTY); setStep(0); setDraft({}); }} className="mt-6 text-sm text-terracotta underline">
          {t("quote.newRequest")}
        </button>
      </div>
    );
  }

  const steps = [t("quote.step1"), t("quote.step2"), t("quote.step3"), t("quote.step4")];

  return (
    <div className="mx-auto max-w-3xl">
      <ol className="mb-8 grid grid-cols-4 gap-2 text-center text-xs sm:text-sm">
        {steps.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <span className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full font-semibold ${i <= step ? "bg-terracotta text-white" : "bg-peach/50 text-brown"}`}>{i + 1}</span>
            <span className={`mt-1 block ${i === step ? "font-semibold text-terracotta" : "text-brown/60"}`}>{label}</span>
          </li>
        ))}
      </ol>

      <div className="space-y-5 rounded-3xl border border-copper/20 bg-card p-6 shadow-sm sm:p-8">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              {t("quote.eventType")}
              <select className={field} value={form.eventType} onChange={(e) => set("eventType", e.target.value)}>
                <option value="">—</option>
                {EVENT_TYPES.map((type) => <option key={type} value={type}>{t(`eventType.${type}`)}</option>)}
              </select>
              {err("eventType")}
            </label>
            <label className="text-sm font-medium">
              {t("quote.eventDate")}
              <input type="date" min={minDate} className={field} value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} />
              {err("eventDate")}
            </label>
            <label className="text-sm font-medium">
              {t("quote.guests")}
              <input type="number" min={10} max={1000} className={field} value={form.guests} onChange={(e) => set("guests", e.target.value)} />
              {err("guests")}
            </label>
            <label className="text-sm font-medium">
              {t("quote.location")}
              <input className={field} value={form.location} onChange={(e) => set("location", e.target.value)} />
              {err("location")}
            </label>
            <label className="text-sm font-medium sm:col-span-2">
              {t("quote.budget")}
              <select className={field} value={form.budget} onChange={(e) => set("budget", e.target.value)}>
                <option value="">—</option>
                {BUDGETS.map((b) => <option key={b} value={b}>{t(`budget.${b}`)}</option>)}
              </select>
              {err("budget")}
            </label>
          </div>
        )}

        {step === 1 && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{t("quote.services")}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {SERVICES.map((s) => (
                  <label key={s} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${form.services.includes(s) ? "border-coral bg-coral/10" : "border-copper/20"}`}>
                    <input type="checkbox" className="accent-terracotta" checked={form.services.includes(s)}
                      onChange={(e) => set("services", e.target.checked ? [...form.services, s] : form.services.filter((x) => x !== s))} />
                    {t(`service.${s}`)}
                  </label>
                ))}
              </div>
              {err("services")}
            </fieldset>
            <label className="block text-sm font-medium">
              {t("quote.package")}
              <select className={field} value={form.packageId} onChange={(e) => { set("packageId", e.target.value); writeDraft({ packageId: (e.target.value || undefined) as QuoteDraft["packageId"] }); }}>
                <option value="">{t("package.none")}</option>
                {PACKAGES.map((p) => <option key={p} value={p}>{t(`package.${p}`)}</option>)}
              </select>
            </label>
            {form.packageId ? (
              <div className="rounded-2xl border border-coral/40 bg-coral/5 p-4">
                <p className="font-serif text-lg text-terracotta">{t(`package.${form.packageId as PackageId}`)}</p>
                <PackageDetails id={form.packageId as PackageId} compact />
                <Link href="/evenements" className="mt-2 inline-block text-xs text-terracotta underline">{t("events.compare")} →</Link>
              </div>
            ) : (
              <Link href="/evenements" className="text-xs text-terracotta underline">{t("events.compare")} →</Link>
            )}
            <div className="rounded-xl border border-dashed border-copper/40 p-3 text-sm">
              {draft.cake ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>🎂 {t("quote.cakeIncluded", { summary: t("cake.summary", { type: t(`cakeType.${draft.cake.type}`), servings: String(draft.cake.servings), tiers: String(draft.cake.tiers) }) })}</span>
                  <button className="text-terracotta underline" onClick={() => { writeDraft({ cake: undefined }); setDraft((d) => ({ ...d, cake: undefined })); }}>{t("quote.removeCake")}</button>
                </div>
              ) : (
                <Link href="/gateaux" className="text-terracotta underline">🎂 {t("quote.configureCake")}</Link>
              )}
            </div>
            {lines.length > 0 && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-terracotta" checked={form.includeCart} onChange={(e) => set("includeCart", e.target.checked)} />
                {t("quote.includeCart", { n: lines.length, total: formatEUR(totalCents, lang) })}
              </label>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">{t("quote.theme")}<input className={field} value={form.theme} maxLength={120} onChange={(e) => set("theme", e.target.value)} /></label>
              <label className="text-sm font-medium">{t("quote.colors")}<input className={field} value={form.colors} maxLength={120} onChange={(e) => set("colors", e.target.value)} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-terracotta" checked={form.installation} onChange={(e) => set("installation", e.target.checked)} />
              {t("quote.installation")}
            </label>
            <label className="block text-sm font-medium">
              {t("quote.message")}
              <textarea rows={4} className={field} value={form.message} maxLength={1000} onChange={(e) => set("message", e.target.value)} />
              {err("message")}
            </label>
            <EstimateView estimate={estimate} />
          </>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium sm:col-span-2">{t("quote.name")}<input className={field} autoComplete="name" value={form.contact.name} onChange={(e) => setContact("name", e.target.value)} />{err("contact.name")}</label>
            <label className="text-sm font-medium">{t("quote.email")}<input type="email" className={field} autoComplete="email" value={form.contact.email} onChange={(e) => setContact("email", e.target.value)} />{err("contact.email")}</label>
            <label className="text-sm font-medium">{t("quote.phoneOptional")}<input type="tel" className={field} autoComplete="tel" value={form.contact.phone} onChange={(e) => setContact("phone", e.target.value)} />{err("contact.phone")}</label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 text-sm">
            <div>
              <p className="font-serif text-lg text-terracotta">{t("quote.recapEvent")}</p>
              <p>{form.eventType && t(`eventType.${form.eventType as (typeof EVENT_TYPES)[number]}`)} · {form.eventDate} · {form.guests} · {form.location} · {form.budget && t(`budget.${form.budget as (typeof BUDGETS)[number]}`)}</p>
            </div>
            <div>
              <p className="font-serif text-lg text-terracotta">{t("quote.recapServices")}</p>
              <p>{form.services.map((s) => t(`service.${s as (typeof SERVICES)[number]}`)).join(" · ") || "—"}</p>
              {form.packageId && <p>{t(`package.${form.packageId as (typeof PACKAGES)[number]}`)}</p>}
              {draft.cake && <p>🎂 {t(`cakeType.${draft.cake.type}`)} — {String(draft.cake.servings)} · {String(draft.cake.tiers)}</p>}
              {form.includeCart && lines.length > 0 && <p>{t("quote.estimate")} : {formatEUR(totalCents, lang)}</p>}
            </div>
            <div>
              <p className="font-serif text-lg text-terracotta">{t("quote.recapContact")}</p>
              <p>{form.contact.name} · {form.contact.email} {form.contact.phone && `· ${form.contact.phone}`}</p>
            </div>
            <EstimateView estimate={estimate} />
          </div>
        )}

        {err("form")}
        {err("items")}

        <div className="flex justify-between gap-3 pt-2">
          {step > 0 ? (
            <button onClick={() => { setErrors({}); setStep((s) => s - 1); }} className="rounded-full border border-copper/40 px-5 py-3 text-sm">← {t("quote.back")}</button>
          ) : <span />}
          {step < 3 ? (
            <button onClick={next} className="rounded-full bg-terracotta px-6 py-3 text-sm font-medium text-white hover:bg-coral">{t("quote.next")} →</button>
          ) : (
            <button onClick={submit} disabled={sending} className="rounded-full bg-terracotta px-6 py-3 text-sm font-medium text-white hover:bg-coral disabled:opacity-50">
              {sending ? t("quote.sending") : t("quote.submit")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
