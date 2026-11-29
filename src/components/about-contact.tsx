"use client";

import Image from "next/image";
import Link from "next/link";
import { useLang } from "./lang-provider";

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
