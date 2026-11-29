"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { writeDraft } from "@/lib/draft";
import {
  CAKE_FLAVORS,
  CAKE_FROSTINGS,
  CAKE_STYLES,
  CAKE_TYPES,
  cakeSchema,
} from "@/lib/quote";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { useLang } from "./lang-provider";

type Cake = {
  type: (typeof CAKE_TYPES)[number];
  servings: number;
  tiers: number;
  flavors: (typeof CAKE_FLAVORS)[number][];
  filling: string;
  frosting: (typeof CAKE_FROSTINGS)[number];
  colors: string;
  style: (typeof CAKE_STYLES)[number];
  flowers: boolean;
  inscription: string;
};

const TIER_COLORS = ["#FAF7F2", "#F5C5A6", "#F57853", "#C18A50", "#FAF7F2", "#F5C5A6", "#F57853"];

export function CakeConfigurator() {
  const { t } = useLang();
  const router = useRouter();
  const [cake, setCake] = useState<Cake>({
    type: "wedding",
    servings: 80,
    tiers: 3,
    flavors: ["vanilla"],
    filling: "",
    frosting: "buttercream",
    colors: "",
    style: "floral",
    flowers: true,
    inscription: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const set = <K extends keyof Cake>(key: K, value: Cake[K]) => setCake((c) => ({ ...c, [key]: value }));
  const field = "mt-1 w-full rounded-lg border border-copper/40 bg-white px-3 py-2";
  const err = (name: string) => (errors[name] ? <p className="mt-1 text-sm text-terracotta">{t(errors[name])}</p> : null);

  const submit = () => {
    const parsed = cakeSchema.safeParse(cake);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    writeDraft({ cake: parsed.data });
    router.push("/devis");
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="font-serif text-5xl text-terracotta">{t("cake.title")}</h1>
      <p className="mt-2 max-w-3xl text-brown/75">{t("cake.intro")}</p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6 rounded-3xl border border-copper/15 bg-white p-6">
          <fieldset>
            <legend className="mb-2 font-medium">{t("cake.type")}</legend>
            <div className="flex flex-wrap gap-2">
              {CAKE_TYPES.map((type) => (
                <button key={type} aria-pressed={cake.type === type} onClick={() => set("type", type)}
                  className={`rounded-full border px-4 py-2 text-sm ${cake.type === type ? "border-terracotta bg-terracotta text-white" : "border-copper/40"}`}>
                  {t(`cakeType.${type}`)}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              {t("cake.servings")} : <strong>{cake.servings}</strong>
              <input type="range" min={6} max={500} step={2} value={cake.servings} onChange={(e) => set("servings", Number(e.target.value))} className="mt-2 w-full accent-terracotta" />
              {err("servings")}
            </label>
            <label className="text-sm font-medium">
              {t("cake.tiers")} : <strong>{cake.tiers}</strong>
              <input type="range" min={1} max={7} value={cake.tiers} onChange={(e) => set("tiers", Number(e.target.value))} className="mt-2 w-full accent-terracotta" />
            </label>
          </div>
          <fieldset>
            <legend className="mb-2 font-medium">{t("cake.flavors")}</legend>
            <div className="flex flex-wrap gap-2">
              {CAKE_FLAVORS.map((f) => {
                const on = cake.flavors.includes(f);
                return (
                  <button key={f} aria-pressed={on}
                    onClick={() => set("flavors", on ? cake.flavors.filter((x) => x !== f) : cake.flavors.length < 3 ? [...cake.flavors, f] : cake.flavors)}
                    className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-coral bg-coral text-white" : "border-copper/40"}`}>
                    {t(`flavor.${f}`)}
                  </button>
                );
              })}
            </div>
            {err("flavors")}
          </fieldset>
          <label className="block text-sm font-medium">
            {t("cake.filling")}
            <input className={field} value={cake.filling} maxLength={80} onChange={(e) => set("filling", e.target.value)} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              {t("cake.frosting")}
              <select className={field} value={cake.frosting} onChange={(e) => set("frosting", e.target.value as Cake["frosting"])}>
                {CAKE_FROSTINGS.map((f) => <option key={f} value={f}>{t(`frosting.${f}`)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">
              {t("cake.style")}
              <select className={field} value={cake.style} onChange={(e) => set("style", e.target.value as Cake["style"])}>
                {CAKE_STYLES.map((s) => <option key={s} value={s}>{t(`style.${s}`)}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium">
            {t("cake.colors")}
            <input className={field} value={cake.colors} maxLength={80} onChange={(e) => set("colors", e.target.value)} placeholder="ivoire, or, terracotta…" />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={cake.flowers} onChange={(e) => set("flowers", e.target.checked)} className="h-4 w-4 accent-terracotta" />
            {t("cake.flowers")}
          </label>
          <label className="block text-sm font-medium">
            {t("cake.inscription")}
            <input className={field} value={cake.inscription} maxLength={60} onChange={(e) => set("inscription", e.target.value)} />
            {err("inscription")}
          </label>
        </div>

        <aside className="h-fit rounded-3xl border border-copper/20 bg-gradient-to-b from-peach/30 to-white p-6 text-center lg:sticky lg:top-24">
          <p className="font-serif text-2xl text-terracotta">{t("cake.preview")}</p>
          <div className="mx-auto mt-6 flex flex-col-reverse items-center" aria-hidden="true">
            {Array.from({ length: cake.tiers }).map((_, i) => (
              <div key={i} className="relative rounded-t-lg border border-copper/40 shadow-sm"
                style={{ width: `${220 - i * (140 / Math.max(cake.tiers, 2))}px`, height: 38, backgroundColor: TIER_COLORS[i] }}>
                {cake.flowers && i === cake.tiers - 1 && <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xl">🌸</span>}
              </div>
            ))}
            <div className="h-2 w-64 rounded-full bg-copper/50" />
          </div>
          <p className="mt-6 text-sm">
            {t("cake.summary", { type: t(`cakeType.${cake.type}`), servings: cake.servings, tiers: cake.tiers })}
          </p>
          <p className="mt-1 text-sm text-brown/70">{cake.flavors.map((f) => t(`flavor.${f}`)).join(" · ")}</p>
          {cake.inscription && <p className="mt-2 font-serif italic text-terracotta">« {cake.inscription} »</p>}
          <p className="mt-4 text-xs text-brown/60">{t("cake.quoteNote")}</p>
          <button onClick={submit} className="mt-6 w-full rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral">
            {t("cake.next")}
          </button>
        </aside>
      </div>
    </section>
  );
}
