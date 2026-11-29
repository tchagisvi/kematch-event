"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { writeDraft } from "@/lib/draft";
import { EVENT_TYPES, PACKAGES, SERVICES } from "@/lib/quote";
import { useLang } from "./lang-provider";

const SERVICE_EMOJI: Record<(typeof SERVICES)[number], string> = {
  sweets: "🧁", savory: "🥟", mocktailBar: "🍹", cocktailBar: "🍸", drinks: "🍋",
  cake: "🎂", sweetTable: "🍬", decoration: "🕯️", flowers: "💐", staff: "🤵",
};

export function EventsPage() {
  const { t } = useLang();
  const router = useRouter();

  return (
    <>
      <section className="bg-gradient-to-br from-peach/50 via-ivory to-ivory">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center">
          <h1 className="font-serif text-5xl text-terracotta">{t("events.title")}</h1>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-brown/80">{t("events.intro")}</p>
          <ul className="mt-8 flex flex-wrap justify-center gap-2">
            {EVENT_TYPES.filter((e) => e !== "other").map((e) => (
              <li key={e} className="rounded-full border border-copper/30 bg-white px-4 py-1.5 text-sm">{t(`eventType.${e}`)}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-center font-serif text-4xl text-terracotta">{t("events.packagesTitle")}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {PACKAGES.map((id, i) => (
            <article
              key={id}
              className={`flex flex-col rounded-3xl border p-6 shadow-sm ${i === 3 ? "border-copper bg-gradient-to-b from-brown to-terracotta text-ivory" : "border-copper/20 bg-white"}`}
            >
              <p className={`text-xs uppercase tracking-[0.25em] ${i === 3 ? "text-peach" : "text-copper"}`}>{"★".repeat(i + 1)}</p>
              <h3 className="mt-2 font-serif text-2xl">{t(`package.${id}`)}</h3>
              <p className={`mt-2 text-sm ${i === 3 ? "text-ivory/80" : "text-brown/70"}`}>{t(`package.${id}.desc`)}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {t(`package.${id}.features`).split("|").map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
              <p className="mt-4 font-serif text-lg">{t("events.onQuote")}</p>
              <button
                onClick={() => {
                  writeDraft({ packageId: id });
                  router.push("/devis");
                }}
                className={`mt-4 rounded-full px-5 py-3 text-sm font-medium ${i === 3 ? "bg-ivory text-terracotta hover:bg-peach" : "bg-terracotta text-white hover:bg-coral"}`}
              >
                {t("events.choose")}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center font-serif text-4xl text-terracotta">{t("events.servicesTitle")}</h2>
          <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-5">
            {SERVICES.map((s) => (
              <li key={s} className="rounded-3xl border border-copper/15 p-5 text-center">
                <span className="text-4xl" aria-hidden="true">{SERVICE_EMOJI[s]}</span>
                <p className="mt-2 text-sm font-medium">{t(`service.${s}`)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <Link href="/devis" className="rounded-full bg-terracotta px-8 py-4 font-medium text-white hover:bg-coral">{t("hero.ctaQuote")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
