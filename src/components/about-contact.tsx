"use client";

import Image from "next/image";
import Link from "next/link";
import { whatsappUrl } from "@/lib/notify";
import { useLang } from "./lang-provider";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export function AboutPage() {
  const { t } = useLang();
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2">
      <Image src="/logo/kematch-event-logo.webp" alt="KEMATCH EVENT" width={1254} height={1254} className="w-full rounded-[2rem] mix-blend-multiply dark:mix-blend-normal dark:bg-[#FAF7F2]" />
      <div>
        <h1 className="font-serif text-5xl text-terracotta">{t("about.title")}</h1>
        <p className="mt-6 text-lg leading-relaxed">{t("about.p1")}</p>
        <p className="mt-4 leading-relaxed text-brown/80">{t("about.p2")}</p>
        <p className="mt-4 leading-relaxed text-brown/80">{t("about.p3")}</p>
        <Link href="/evenements" className="mt-8 inline-block rounded-full bg-terracotta px-6 py-3 font-medium text-white">{t("nav.events")} →</Link>
      </div>
    </section>
  );
}

export function ContactPage() {
  const { t } = useLang();
  return (
    <section className="mx-auto max-w-3xl px-4 py-14 text-center">
      <h1 className="font-serif text-5xl text-terracotta">{t("contact.title")}</h1>
      <p className="mt-4 text-lg text-brown/80">{t("contact.text")}</p>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <a href={whatsappUrl(WHATSAPP, "Bonjour KEMATCH EVENT, ")} target="_blank" rel="noopener noreferrer"
          className="rounded-3xl bg-[#25D366] p-8 text-white shadow-sm hover:brightness-95">
          <span className="text-4xl" aria-hidden="true">💬</span>
          <p className="mt-2 text-lg font-medium">{t("contact.whatsapp")}</p>
        </a>
        <Link href="/devis" className="rounded-3xl bg-terracotta p-8 text-white shadow-sm hover:bg-coral">
          <span className="text-4xl" aria-hidden="true">📝</span>
          <p className="mt-2 text-lg font-medium">{t("contact.quote")}</p>
        </Link>
      </div>
      {EMAIL && <p className="mt-8">✉️ <a href={`mailto:${EMAIL}`} className="text-terracotta underline">{EMAIL}</a></p>}
      <p className="mt-4 text-sm text-brown/60">{t("contact.area")}</p>
    </section>
  );
}
