"use client";

import Link from "next/link";
import { useState } from "react";
import { CONTACT_SUBJECTS, contactMessageSchema } from "@/lib/contact";
import { whatsappUrl } from "@/lib/notify";
import { CONTACT_EMAIL, WHATSAPP_NUMBER, configuredSocialLinks } from "@/lib/social";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { useLang } from "./lang-provider";
import { SocialIcon } from "./social-icon";

const EMPTY = { name: "", email: "", phone: "", subject: "", orderReference: "", message: "", consent: false, website: "" };

export function ContactPage() {
  const { t } = useLang();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const set = (key: keyof typeof EMPTY, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }));
  const field = "mt-1 w-full rounded-lg border border-copper/40 bg-card px-3 py-2 focus:border-terracotta focus:outline-none";
  const err = (name: string) => (errors[name] ? <p id={`${name}-error`} className="mt-1 text-sm text-terracotta">{t(errors[name])}</p> : null);
  const aria = (name: string) => ({ "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `${name}-error` : undefined });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const local = contactMessageSchema.safeParse(form);
    if (!local.success) {
      setErrors(toFieldErrors(local.error));
      return;
    }
    setErrors({});
    setSending(true);
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setSent(json.reference);
        setForm(EMPTY);
      } else {
        setErrors(json.errors ?? { form: "err.generic" });
      }
    } catch {
      setErrors({ form: "err.generic" });
    } finally {
      setSending(false);
    }
  };

  const socials = configuredSocialLinks();

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-serif text-5xl text-terracotta">{t("contact.title")}</h1>
      <p className="mt-3 max-w-3xl text-lg text-brown/80">{t("contact.text")}</p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        {/* Form */}
        <div className="rounded-3xl border border-copper/20 bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-serif text-2xl">{t("contact.formTitle")}</h2>
          {sent ? (
            <div role="status" className="mt-6 rounded-2xl bg-peach/30 p-6 text-center">
              <p className="text-4xl" aria-hidden="true">💌</p>
              <p className="mt-3 font-serif text-2xl text-terracotta">{t("contact.sentTitle")}</p>
              <p className="mt-2" data-testid="contact-success">{t("contact.sentText", { ref: sent })}</p>
              <button onClick={() => setSent(null)} className="mt-4 text-sm text-terracotta underline">{t("contact.another")}</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">{t("quote.name")}<input className={field} autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} {...aria("name")} />{err("name")}</label>
                <label className="text-sm font-medium">{t("quote.email")}<input type="email" className={field} autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} {...aria("email")} />{err("email")}</label>
                <label className="text-sm font-medium">{t("quote.phoneOptional")}<input type="tel" className={field} autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} {...aria("phone")} />{err("phone")}</label>
                <label className="text-sm font-medium">
                  {t("contact.subject")}
                  <select className={field} value={form.subject} onChange={(e) => set("subject", e.target.value)} {...aria("subject")}>
                    <option value="">—</option>
                    {CONTACT_SUBJECTS.map((s) => <option key={s} value={s}>{t(`subject.${s}`)}</option>)}
                  </select>
                  {err("subject")}
                </label>
              </div>
              {(form.subject === "order" || form.subject === "quote") && (
                <label className="block text-sm font-medium">
                  {t("contact.reference")}
                  <input className={field} placeholder="KMO-… / KME-…" value={form.orderReference} onChange={(e) => set("orderReference", e.target.value)} {...aria("orderReference")} />
                  {err("orderReference")}
                </label>
              )}
              <label className="block text-sm font-medium">
                {t("contact.message")}
                <textarea rows={6} maxLength={2000} className={field} value={form.message} onChange={(e) => set("message", e.target.value)} {...aria("message")} />
                <span className="mt-1 block text-right text-xs text-brown/50">{form.message.length} / 2000</span>
                {err("message")}
              </label>
              {/* Honeypot against spam bots: hidden from people and assistive tech */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.website} onChange={(e) => set("website", e.target.value)} />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1 accent-terracotta" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} {...aria("consent")} />
                <span>{t("contact.consent")} (<Link href="/infos/confidentialite" className="underline" target="_blank">{t("footer.privacy")}</Link>)</span>
              </label>
              {err("consent")}
              {err("form")}
              <button type="submit" disabled={sending} className="w-full rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral disabled:opacity-50">
                {sending ? t("quote.sending") : t("contact.send")}
              </button>
            </form>
          )}
        </div>

        {/* Direct channels */}
        <aside className="space-y-4">
          <a href={whatsappUrl(WHATSAPP_NUMBER, t("whatsapp.prefill"))} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-3xl bg-[#25D366] p-6 text-white shadow-sm hover:brightness-95">
            <SocialIcon id="whatsapp" className="h-10 w-10" />
            <span>
              <span className="block text-lg font-semibold">{t("contact.whatsapp")}</span>
              <span className="text-sm text-white/90">{t("contact.whatsappHint")}</span>
            </span>
          </a>
          <Link href="/devis" className="flex items-center gap-4 rounded-3xl bg-terracotta p-6 text-white shadow-sm hover:bg-coral">
            <span className="text-4xl" aria-hidden="true">📝</span>
            <span>
              <span className="block text-lg font-semibold">{t("contact.quote")}</span>
              <span className="text-sm text-white/90">{t("contact.quoteHint")}</span>
            </span>
          </Link>
          <div className="rounded-3xl border border-copper/20 bg-card p-6 text-sm">
            {CONTACT_EMAIL && <p>✉️ <a href={`mailto:${CONTACT_EMAIL}`} className="text-terracotta underline">{CONTACT_EMAIL}</a></p>}
            <p className="mt-2">📍 {t("contact.area")}</p>
            <p className="mt-2">🕒 {t("contact.hours")}</p>
            {socials.length > 0 && (
              <>
                <p className="mt-4 font-semibold">{t("footer.follow")}</p>
                <ul className="mt-2 flex gap-2">
                  {socials.map((s) => (
                    <li key={s.id}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-copper/40 hover:border-terracotta hover:text-terracotta">
                        <SocialIcon id={s.id} />
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
