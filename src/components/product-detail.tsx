"use client";

import Link from "next/link";
import { useState } from "react";
import { PRODUCTS, getProduct, isOrderable, unitPriceCents } from "@/lib/catalogue";
import { clampQty } from "@/lib/cart";
import { formatEUR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";
import { ProductCard } from "./product-card";
import { ProductVisual } from "./product-visual";

export function ProductDetail({ id }: { id: string }) {
  const product = getProduct(id)!;
  const { lang, t } = useLang();
  const { add } = useCart();
  const [variantId, setVariantId] = useState(product.variants?.[3]?.id ?? product.variants?.[0]?.id);
  const [qty, setQty] = useState(product.minQty);
  const [added, setAdded] = useState(false);
  const orderable = isOrderable(product);
  const unit = unitPriceCents(product, variantId) ?? product.priceCents;
  const related = PRODUCTS.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 3);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/boutique" className="text-sm text-terracotta underline">← {t("product.back")}</Link>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-copper/15 shadow-sm">
          <ProductVisual product={product} size="lg" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-copper">{t(`cat.${product.category}`)}</p>
          <h1 className="mt-2 font-serif text-4xl text-terracotta">{product.name[lang]}</h1>
          <p className="mt-4 text-lg text-brown/80">{product.description[lang]}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {product.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-peach/40 px-3 py-1 text-xs">{t(`tag.${tag}`)}</span>
            ))}
            {product.abv !== undefined && (
              <span className="rounded-full bg-brown/10 px-3 py-1 text-xs">{t("product.abv", { n: product.abv })}</span>
            )}
          </div>

          <p className="mt-6 text-3xl font-semibold text-terracotta">
            {formatEUR(unit, lang)} <span className="text-base font-normal text-brown/60">{t(`unit.${product.unit}`)}</span>
          </p>
          <ul className="mt-3 space-y-1 text-sm text-brown/70">
            <li>{t("product.min", { n: product.minQty })}</li>
            <li>{t("product.leadTime", { n: product.leadTimeDays })}</li>
            <li>{t("product.allergens")}</li>
          </ul>

          {!orderable ? (
            <div className="mt-6 rounded-2xl border border-copper/30 bg-white p-5">
              <p className="text-sm">{t("product.alcoholNotice")}</p>
              <Link href="/devis" className="mt-4 inline-block rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral">
                {t("nav.quote")}
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-4 rounded-2xl border border-copper/20 bg-white p-5">
              {product.variants?.length ? (
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">{t("product.variant")}</legend>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <button
                        key={v.id}
                        aria-pressed={variantId === v.id}
                        onClick={() => setVariantId(v.id)}
                        className={`rounded-full border px-4 py-2 text-sm ${variantId === v.id ? "border-terracotta bg-terracotta text-white" : "border-copper/40"}`}
                      >
                        {v.label} · {formatEUR(v.priceCents, lang)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              <div className="flex flex-wrap items-end gap-4">
                <label className="text-sm font-medium">
                  {t("product.qty")}
                  <div className="mt-1 flex items-center gap-2">
                    <button className="h-10 w-10 rounded-full border border-copper/40" onClick={() => setQty((q) => clampQty(product, q - product.minQty))} aria-label="-">−</button>
                    <input
                      type="number"
                      min={product.minQty}
                      value={qty}
                      onChange={(e) => setQty(Number(e.target.value))}
                      onBlur={() => setQty((q) => clampQty(product, q))}
                      className="w-24 rounded-lg border border-copper/40 px-3 py-2 text-center"
                    />
                    <button className="h-10 w-10 rounded-full border border-copper/40" onClick={() => setQty((q) => clampQty(product, q + product.minQty))} aria-label="+">+</button>
                  </div>
                </label>
                <p className="text-lg">{t("product.total", { total: formatEUR(unit * clampQty(product, qty), lang) })}</p>
              </div>
              <button
                onClick={() => {
                  add(product, variantId, clampQty(product, qty));
                  setAdded(true);
                }}
                className="w-full rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral"
              >
                {added ? t("product.added") : t("product.addToCart")}
              </button>
              {added && (
                <Link href="/panier" className="block text-center text-sm text-terracotta underline">{t("nav.cart")} →</Link>
              )}
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-16">
          <h2 className="font-serif text-3xl text-terracotta">{t("product.related")}</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <li key={p.id}><ProductCard product={p} /></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
