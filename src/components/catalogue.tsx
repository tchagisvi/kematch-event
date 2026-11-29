"use client";

import { useState } from "react";
import { CATEGORIES, productsByCategory, type Category, type Product } from "@/lib/catalogue";
import { formatEUR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";

export function Catalogue() {
  const { t } = useLang();
  const [category, setCategory] = useState<Category | "all">("all");
  const products = productsByCategory(category);

  return (
    <section id="catalogue" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14">
      <h2 className="font-serif text-4xl text-terracotta">{t("catalogue.title")}</h2>
      <p className="mt-2 max-w-2xl text-brown/80">{t("catalogue.intro")}</p>

      <div role="tablist" aria-label={t("catalogue.title")} className="mt-6 flex flex-wrap gap-2">
        {(["all", ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            role="tab"
            aria-selected={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              category === cat
                ? "border-terracotta bg-terracotta text-white"
                : "border-copper/40 bg-white hover:border-terracotta"
            }`}
          >
            {t(`cat.${cat}`)}
          </button>
        ))}
      </div>

      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProductCard({ product }: { product: Product }) {
  const { lang, t } = useLang();
  const { lines, add } = useCart();
  const inCart = lines.find((line) => line.productId === product.id);
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-copper/20 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div
        className="relative flex h-36 items-center justify-center bg-gradient-to-br from-peach/60 to-ivory text-6xl"
        aria-hidden="true"
      >
        {product.emoji}
        <span className="absolute right-2 top-2 rounded bg-white/80 px-2 py-0.5 text-[10px] uppercase tracking-wide text-brown/60">
          {t("product.illustration")}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs uppercase tracking-widest text-copper">{t(`cat.${product.category}`)}</p>
        <h3 className="font-serif text-xl text-brown">{product.name[lang]}</h3>
        <p className="text-sm text-brown/80">{product.description[lang]}</p>
        <p className="text-xs text-brown/60">{t("product.allergens")}</p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <p>
            <span className="text-lg font-semibold text-terracotta">{formatEUR(product.priceCents, lang)}</span>{" "}
            <span className="text-sm text-brown/70">{t(`unit.${product.unit}`)}</span>
            <br />
            <span className="text-xs text-brown/60">{t("product.min", { n: product.minQty })}</span>
          </p>
          <button
            onClick={() => add(product)}
            aria-label={`${t("product.add")} ${product.name[lang]}`}
            className="rounded-full bg-terracotta px-4 py-2 text-sm font-medium text-white hover:bg-coral"
          >
            {inCart ? `${t("product.added")} (${inCart.qty})` : t("product.add")}
          </button>
        </div>
      </div>
    </article>
  );
}
