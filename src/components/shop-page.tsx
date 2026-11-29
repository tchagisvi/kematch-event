"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  COLORS,
  TAGS,
  filterProducts,
  type Category,
  type Color,
  type SortKey,
  type Tag,
} from "@/lib/catalogue";
import { useLang } from "./lang-provider";
import { ProductCard } from "./product-card";

const PRICE_STEPS = [0, 200, 300, 500, 1000] as const; // 0 = no limit
const SWATCH: Record<Color, string> = {
  red: "#C93420", pink: "#F28DB2", orange: "#F57853", yellow: "#F2C94C", green: "#5FAD56",
  blue: "#3A86FF", purple: "#8E5AC8", white: "#FFFFFF", brown: "#75452D",
};

export function ShopPage() {
  const { lang, t } = useLang();
  const [category, setCategory] = useState<Category | "all">("all");
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState<Tag[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [maxPrice, setMaxPrice] = useState(0);
  const [sort, setSort] = useState<SortKey>("featured");

  // Read ?categorie= from the URL after hydration (keeps the page prerenderable).
  useEffect(() => {
    const cat = new URLSearchParams(window.location.search).get("categorie");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL
    if (cat && (CATEGORIES as readonly string[]).includes(cat)) setCategory(cat as Category);
  }, []);

  const products = useMemo(
    () => filterProducts({ category, query, tags, colors, maxPriceCents: maxPrice || undefined, sort, lang }),
    [category, query, tags, colors, maxPrice, sort, lang],
  );

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  const reset = () => {
    setCategory("all");
    setQuery("");
    setTags([]);
    setColors([]);
    setMaxPrice(0);
    setSort("featured");
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="font-serif text-5xl text-terracotta">{t("shop.title")}</h1>
      <p className="mt-2 text-brown/75">{t("shop.intro")}</p>

      <div role="tablist" aria-label={t("shop.title")} className="mt-8 flex flex-wrap gap-2">
        {(["all", ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            role="tab"
            aria-selected={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              category === cat ? "border-terracotta bg-terracotta text-white" : "border-copper/40 bg-white hover:border-terracotta"
            }`}
          >
            {t(`cat.${cat}`)}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-6 rounded-3xl border border-copper/15 bg-white p-5 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center justify-between">
            <p className="font-serif text-xl">{t("shop.filters")}</p>
            <button onClick={reset} className="text-xs text-terracotta underline">{t("shop.reset")}</button>
          </div>
          <label className="block text-sm">
            <span className="sr-only">{t("shop.search")}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("shop.search")}
              className="w-full rounded-full border border-copper/40 px-4 py-2"
            />
          </label>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{t("shop.filters")}</legend>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((tag) => (
                <button
                  key={tag}
                  aria-pressed={tags.includes(tag)}
                  onClick={() => setTags((v) => toggle(v, tag))}
                  className={`rounded-full border px-3 py-1 text-xs ${tags.includes(tag) ? "border-coral bg-coral text-white" : "border-copper/30"}`}
                >
                  {t(`tag.${tag}`)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{t("shop.colors")}</legend>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((color) => (
                <button
                  key={color}
                  title={t(`color.${color}`)}
                  aria-label={t(`color.${color}`)}
                  aria-pressed={colors.includes(color)}
                  onClick={() => setColors((v) => toggle(v, color))}
                  className={`h-7 w-7 rounded-full border-2 ${colors.includes(color) ? "border-terracotta ring-2 ring-coral/40" : "border-copper/30"}`}
                  style={{ backgroundColor: SWATCH[color] }}
                />
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-medium">
            {t("shop.maxPrice")}
            <select value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-copper/40 px-3 py-2">
              {PRICE_STEPS.map((step) => (
                <option key={step} value={step}>
                  {step === 0 ? t("shop.noLimit") : `≤ ${(step / 100).toFixed(2).replace(".", ",")} €`}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            {t("shop.sort")}
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="mt-1 w-full rounded-lg border border-copper/40 px-3 py-2">
              {(["featured", "price-asc", "price-desc", "name"] as const).map((s) => (
                <option key={s} value={s}>{t(`sort.${s}`)}</option>
              ))}
            </select>
          </label>
        </aside>

        <div>
          <p className="mb-4 text-sm text-brown/60" aria-live="polite">{t("shop.results", { n: products.length })}</p>
          {products.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-copper/40 bg-white p-10 text-center">{t("shop.empty")}</p>
          ) : (
            <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p) => (
                <li key={p.id}><ProductCard product={p} /></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
