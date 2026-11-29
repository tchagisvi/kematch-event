"use client";

import Link from "next/link";
import { isOrderable, type Product } from "@/lib/catalogue";
import { formatEUR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";
import { ProductVisual } from "./product-visual";

export function ProductCard({ product }: { product: Product }) {
  const { lang, t } = useLang();
  const { lines, add } = useCart();
  const orderable = isOrderable(product);
  const hasVariants = Boolean(product.variants?.length);
  const inCart = lines.find((l) => l.kind === "product" && l.productId === product.id);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-copper/15 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <Link href={`/produits/${product.id}`} aria-label={product.name[lang]}>
        <ProductVisual product={product} />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-widest">
          <span className="text-copper">{t(`cat.${product.category}`)}</span>
          {product.tags.includes("bestseller") && (
            <span className="rounded-full bg-coral/15 px-2 py-0.5 text-terracotta">{t("tag.bestseller")}</span>
          )}
        </div>
        <h3 className="font-serif text-xl leading-snug text-brown">
          <Link href={`/produits/${product.id}`} className="hover:text-terracotta">
            {product.name[lang]}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-brown/75">{product.description[lang]}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="leading-tight">
            {hasVariants && <span className="text-xs text-brown/60">{t("product.from")} </span>}
            <span className="text-lg font-semibold text-terracotta">{formatEUR(product.priceCents, lang)}</span>{" "}
            <span className="text-xs text-brown/60">{t(`unit.${product.unit}`)}</span>
            <br />
            <span className="text-xs text-brown/60">
              {orderable ? t("product.min", { n: product.minQty }) : t("product.quoteOnly")}
            </span>
          </p>
          {!orderable ? (
            <Link href="/devis" className="rounded-full border border-terracotta px-3 py-2 text-xs font-medium text-terracotta hover:bg-terracotta hover:text-white">
              {t("nav.quote")}
            </Link>
          ) : hasVariants ? (
            <Link href={`/produits/${product.id}`} className="rounded-full bg-terracotta px-4 py-2 text-sm font-medium text-white hover:bg-coral">
              {t("product.details")}
            </Link>
          ) : (
            <button
              onClick={() => add(product)}
              aria-label={`${t("product.add")} ${product.name[lang]}`}
              className="rounded-full bg-terracotta px-4 py-2 text-sm font-medium text-white hover:bg-coral"
            >
              {inCart ? `${t("product.added")} (${inCart.qty})` : t("product.add")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
