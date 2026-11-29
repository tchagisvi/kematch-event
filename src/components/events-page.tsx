"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { writeDraft } from "@/lib/draft";
import { PACKAGE_ROWS } from "@/lib/packages";
import { EVENT_TYPES, PACKAGES, SERVICES, type PackageId } from "@/lib/quote";
import { useLang } from "./lang-provider";

const SERVICE_EMOJI: Record<(typeof SERVICES)[number], string> = {
  sweets: "🧁", savory: "🥟", mocktailBar: "🍹", cocktailBar: "🍸", drinks: "🍋",
  cake: "🎂", sweetTable: "🍬", decoration: "🕯️", flowers: "💐", staff: "🤵",
};

export function PackageDetails({ id, compact = false }: { id: PackageId; compact?: boolean }) {
  const { t } = useLang();
  return (
    <div>
      <p className="text-sm">{t(`package.${id}.desc`)}</p>
      <p className="mt-2 text-sm"><strong>{t("events.idealFor")}</strong> {t(`package.${id}.ideal`)}</p>
      <ul className={`mt-3 space-y-1.5 text-sm ${compact ? "" : "flex-1"}`}>
        {t(`package.${id}.features`).split("|").map((f) => (
          <li key={f} className="flex gap-2"><span aria-hidden="true">✓</span><span>{f}</span></li>
        ))}
      </ul>
    </div>
  );
}

export function EventsPage() {
  const { t } = useLang();
  const router = useRouter();
  const choose = (id: PackageId) => {
    writeDraft({ packageId: id });
    router.push("/devis");
  };

  return (
    <>
      <section className="bg-gradient-to-br from-peach/50 via-ivory to-ivory">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center">
          <h1 className="font-serif text-5xl text-terracotta">{t("events.title")}</h1>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-brown/80">{t("events.intro")}</p>
          <ul className="mt-8 flex flex-wrap justify-center gap-2">
            {EVENT_TYPES.filter((e) => e !== "other").map((e) => (
              <li key={e} className="rounded-full border border-copper/30 bg-card px-4 py-1.5 text-sm">{t(`eventType.${e}`)}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-center font-serif text-4xl text-terracotta">{t("events.howTitle")}</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {(["1", "2", "3", "4"] as const).map((n) => (
            <li key={n} className="rounded-3xl border border-copper/15 bg-card p-6 text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-terracotta font-semibold text-white">{n}</span>
              <p className="mt-3 text-sm">{t(`events.how${n}`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Packages */}
      <section className="mx-auto max-w-7xl px-4 pb-14">
        <h2 className="text-center font-serif text-4xl text-terracotta">{t("events.packagesTitle")}</h2>
        <p className="mx-auto mt-3 max-w-3xl text-center text-brown/75">{t("events.packagesIntro")}</p>
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {PACKAGES.map((id, i) => (
            <article
              key={id}
              id={id}
              className={`flex flex-col rounded-3xl border p-6 shadow-sm ${i === 3 ? "border-copper bg-gradient-to-b from-[#5b3523] to-terracotta text-[#FAF7F2]" : "border-copper/20 bg-card"}`}
            >
              <p className={`text-xs uppercase tracking-[0.25em] ${i === 3 ? "text-peach" : "text-copper"}`}>{"★".repeat(i + 1)}</p>
              <h3 className="mt-2 font-serif text-2xl">{t(`package.${id}`)}</h3>
              <div className="mt-2 flex-1"><PackageDetails id={id} /></div>
              <p className="mt-5 font-serif text-lg">{t("events.onQuote")}</p>
              <p className={`text-xs ${i === 3 ? "text-[#FAF7F2]/80" : "text-brown/60"}`}>{t("events.priceNote")}</p>
              <button
                onClick={() => choose(id)}
                className={`mt-4 rounded-full px-5 py-3 text-sm font-medium ${i === 3 ? "bg-[#FAF7F2] text-terracotta hover:bg-peach" : "bg-terracotta text-white hover:bg-coral"}`}
              >
                {t("events.choose")}
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Comparison table */}
      <section className="mx-auto max-w-6xl px-4 pb-14">
        <h2 className="text-center font-serif text-3xl text-terracotta">{t("events.compare")}</h2>
        <div className="mt-8 overflow-x-auto rounded-3xl border border-copper/20 bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">{t("events.compare")}</caption>
            <thead>
              <tr className="border-b border-copper/20">
                <th scope="col" className="p-4 text-left font-medium">{t("events.included")}</th>
                {PACKAGES.map((id) => (
                  <th key={id} scope="col" className="p-4 text-center font-serif text-base text-terracotta">{t(`package.${id}`).replace("KEMATCH ", "")}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PACKAGE_ROWS.map((row) => (
                <tr key={row.label} className="border-b border-copper/10 last:border-0">
                  <th scope="row" className="p-3 text-left font-normal">{t(row.label)}</th>
                  {PACKAGES.map((id) => (
                    <td key={id} className="p-3 text-center">
                      {row.included.includes(id) ? (
                        <span className="text-lg text-terracotta" aria-label="✓">✓</span>
                      ) : (
                        <span className="text-brown/30" aria-label="—">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-card py-14">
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
