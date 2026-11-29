"use client";

import Link from "next/link";
import { CartView } from "./cart-view";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";

export function CartPage() {
  const { t } = useLang();
  const { lines } = useCart();
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="mb-6 font-serif text-4xl text-terracotta">{t("cart.title")}</h1>
      <CartView />
      {lines.length > 0 && (
        <div className="mt-6 text-right">
          <Link
            href="/devis"
            className="inline-block rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral"
          >
            {t("cart.toQuote")}
          </Link>
        </div>
      )}
    </section>
  );
}
