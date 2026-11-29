"use client";

import Link from "next/link";
import { MIN_ORDER_CENTS } from "@/lib/checkout";
import { formatEUR } from "@/lib/money";
import { CartLines } from "./cart-lines";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";

export function CartPage() {
  const { lang, t } = useLang();
  const { lines, totalCents } = useCart();

  return (
    <section className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="mb-8 font-serif text-5xl text-terracotta">{t("cart.title")}</h1>
      {lines.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-copper/40 bg-white p-12 text-center">
          <p className="text-5xl" aria-hidden="true">🛒</p>
          <p className="mt-4">{t("cart.empty")}</p>
          <Link href="/boutique" className="mt-6 inline-block rounded-full bg-terracotta px-6 py-3 font-medium text-white">{t("cart.browse")}</Link>
        </div>
      ) : (
        <div className="rounded-3xl border border-copper/20 bg-white px-6 shadow-sm">
          <CartLines />
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-copper/20 py-5">
            <p className="max-w-md text-sm text-brown/70">{t("cart.note")}</p>
            <p className="text-2xl">
              {t("cart.subtotal")}{lang === "fr" ? " : " : ": "}
              <strong className="text-terracotta" data-testid="cart-total">{formatEUR(totalCents, lang)}</strong>
            </p>
          </div>
          {totalCents < MIN_ORDER_CENTS && (
            <p className="pb-4 text-right text-sm text-terracotta">{t("checkout.minOrder", { amount: formatEUR(MIN_ORDER_CENTS, lang) })}</p>
          )}
          <div className="flex flex-wrap justify-end gap-3 pb-6">
            <Link href="/devis" className="rounded-full border border-terracotta px-6 py-3 font-medium text-terracotta">{t("cart.toQuote")}</Link>
            <Link
              href="/commande"
              aria-disabled={totalCents < MIN_ORDER_CENTS}
              className={`rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral ${totalCents < MIN_ORDER_CENTS ? "pointer-events-none opacity-40" : ""}`}
            >
              {t("cart.checkout")} →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
