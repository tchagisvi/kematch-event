"use client";

import Link from "next/link";
import { useLang } from "./lang-provider";

export function Hero() {
  const { t } = useLang();
  return (
    <section className="bg-gradient-to-br from-peach/50 via-ivory to-ivory">
      <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
        <p className="text-sm uppercase tracking-[0.3em] text-copper">{t("hero.slogan")}</p>
        <h1 className="mx-auto mt-4 max-w-3xl font-serif text-4xl leading-tight text-terracotta sm:text-6xl">
          {t("hero.title")}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-brown/80">{t("hero.subtitle")}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/#catalogue"
            className="rounded-full bg-terracotta px-6 py-3 font-medium text-white shadow hover:bg-coral"
          >
            {t("hero.ctaDiscover")}
          </Link>
          <Link
            href="/devis"
            className="rounded-full border border-terracotta px-6 py-3 font-medium text-terracotta hover:bg-terracotta hover:text-white"
          >
            {t("hero.ctaQuote")}
          </Link>
        </div>
      </div>
    </section>
  );
}
