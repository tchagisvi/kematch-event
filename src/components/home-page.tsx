"use client";

import Image from "next/image";
import Link from "next/link";
import { CATEGORIES, PRODUCTS } from "@/lib/catalogue";
import { useLang } from "./lang-provider";
import { ProductCard } from "./product-card";

const CATEGORY_EMOJI = { sweet: "🧁", savory: "🥟", mocktail: "🍹", signature: "✨", drink: "🍋", cocktail: "🍸" } as const;

export function HomePage() {
  const { t } = useLang();
  const featured = PRODUCTS.filter((p) => p.featured && p.category !== "signature" && !p.alcoholic).slice(0, 6);
  const signature = PRODUCTS.filter((p) => p.category === "signature").slice(0, 4);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-peach/60 via-ivory to-ivory">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-coral/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-copper/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div className="text-center lg:text-left">
            <p className="text-sm uppercase tracking-[0.35em] text-copper">{t("hero.slogan")}</p>
            <h1 className="mt-4 font-serif text-5xl leading-tight text-terracotta sm:text-6xl">{t("hero.title")}</h1>
            <p className="mt-6 max-w-xl text-lg text-brown/80 lg:mx-0 mx-auto">{t("hero.subtitle")}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href="/boutique" className="rounded-full bg-terracotta px-6 py-3 font-medium text-white shadow-lg shadow-terracotta/20 hover:bg-coral">
                {t("hero.ctaDiscover")}
              </Link>
              <Link href="/box" className="rounded-full bg-copper px-6 py-3 font-medium text-white hover:bg-brown">
                {t("hero.ctaOrder")}
              </Link>
              <Link href="/devis" className="rounded-full border border-terracotta bg-card/60 px-6 py-3 font-medium text-terracotta hover:bg-terracotta hover:text-white">
                {t("hero.ctaQuote")}
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-md">
            <Image
              src="/logo/kematch-event-logo.webp"
              alt="KEMATCH EVENT — Buffets mignardises, mocktails, décoration, gâteaux de mariage"
              width={1254}
              height={1254}
              priority
              className="w-full rounded-[2.5rem] mix-blend-multiply dark:mix-blend-normal dark:bg-[#FAF7F2]"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-center font-serif text-4xl text-terracotta">{t("home.categoriesTitle")}</h2>
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((cat) => (
            <li key={cat}>
              <Link
                href={`/boutique?categorie=${cat}`}
                className="flex h-full flex-col items-center rounded-3xl border border-copper/15 bg-card p-5 text-center shadow-sm transition hover:-translate-y-1 hover:border-coral hover:shadow-lg"
              >
                <span className="text-4xl" aria-hidden="true">{CATEGORY_EMOJI[cat]}</span>
                <span className="mt-3 font-serif text-lg text-brown">{t(`cat.${cat}`)}</span>
                <span className="mt-1 text-xs text-brown/60">{t(`catDesc.${cat}`)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-4xl text-terracotta">{t("home.featuredTitle")}</h2>
          <Link href="/boutique" className="text-sm font-medium text-terracotta underline">{t("home.seeAll")}</Link>
        </div>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <li key={p.id}><ProductCard product={p} /></li>
          ))}
        </ul>
      </section>

      {/* Signature */}
      <section className="mt-12 bg-gradient-to-br from-terracotta to-coral py-16 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="font-serif text-4xl">{t("home.signatureTitle")}</h2>
          <p className="mt-2 max-w-2xl text-white/85">{t("home.signatureText")}</p>
          <ul className="mt-8 grid gap-6 text-brown sm:grid-cols-2 lg:grid-cols-4">
            {signature.map((p) => (
              <li key={p.id}><ProductCard product={p} /></li>
            ))}
          </ul>
        </div>
      </section>

      {/* Box / Cakes / Events */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-16 md:grid-cols-3">
        {[
          { href: "/box", emoji: "🎁", title: "home.boxTitle", text: "home.boxText", cta: "nav.box" },
          { href: "/gateaux", emoji: "🎂", title: "home.cakesTitle", text: "home.cakesText", cta: "nav.cakes" },
          { href: "/evenements", emoji: "💐", title: "home.eventsTitle", text: "home.eventsText", cta: "nav.events" },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group rounded-3xl border border-copper/20 bg-card p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <span className="text-5xl" aria-hidden="true">{card.emoji}</span>
            <h3 className="mt-4 font-serif text-2xl text-terracotta">{t(card.title as "home.boxTitle")}</h3>
            <p className="mt-2 text-brown/75">{t(card.text as "home.boxText")}</p>
            <span className="mt-6 inline-block font-medium text-copper group-hover:text-terracotta">{t(card.cta as "nav.box")} →</span>
          </Link>
        ))}
      </section>

      {/* Why */}
      <section className="bg-card py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center font-serif text-4xl text-terracotta">{t("home.whyTitle")}</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {(["1", "2", "3"] as const).map((n, i) => (
              <div key={n} className="text-center">
                <span className="text-4xl" aria-hidden="true">{["🤲", "🎨", "🚚"][i]}</span>
                <h3 className="mt-3 font-serif text-xl text-brown">{t(`home.why${n}Title`)}</h3>
                <p className="mt-2 text-brown/70">{t(`home.why${n}Text`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h2 className="font-serif text-4xl text-terracotta">{t("home.ctaTitle")}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-brown/75">{t("home.ctaText")}</p>
        <Link href="/devis" className="mt-8 inline-block rounded-full bg-terracotta px-8 py-4 text-lg font-medium text-white shadow-lg shadow-terracotta/20 hover:bg-coral">
          {t("hero.ctaQuote")}
        </Link>
      </section>
    </>
  );
}
