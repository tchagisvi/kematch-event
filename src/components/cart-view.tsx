"use client";

import Link from "next/link";
import { getProduct } from "@/lib/catalogue";
import { lineTotalCents, formatEUR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";

export function CartView({ readOnly = false }: { readOnly?: boolean }) {
  const { lines, totalCents, update, remove } = useCart();
  const { lang, t } = useLang();

  if (lines.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-copper/40 bg-white p-8 text-center">
        <p>{readOnly ? t("quote.emptySelection") : t("cart.empty")}</p>
        <Link href="/#catalogue" className="mt-4 inline-block font-medium text-terracotta underline">
          {t("cart.browse")}
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-copper/20 bg-white">
      <ul className="divide-y divide-copper/15">
        {lines.map((line) => {
          const product = getProduct(line.productId);
          if (!product) return null;
          return (
            <li key={line.productId} className="flex flex-wrap items-center gap-4 p-4">
              <span className="text-3xl" aria-hidden="true">
                {product.emoji}
              </span>
              <div className="min-w-40 flex-1">
                <p className="font-medium">{product.name[lang]}</p>
                <p className="text-sm text-brown/70">
                  {formatEUR(product.priceCents, lang)} {t(`unit.${product.unit}`)} ·{" "}
                  {t("product.min", { n: product.minQty })}
                </p>
              </div>
              {readOnly ? (
                <span className="text-sm">× {line.qty}</span>
              ) : (
                <label className="flex items-center gap-2 text-sm">
                  <span className="sr-only">{t("cart.qty")}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={product.minQty}
                    step={1}
                    // Commit on blur/Enter so typing "24" is not clamped after the first digit.
                    key={line.qty}
                    defaultValue={line.qty}
                    onBlur={(e) => update(line.productId, Number(e.target.value))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    className="w-24 rounded-lg border border-copper/40 px-3 py-2"
                  />
                </label>
              )}
              <span className="w-24 text-right font-semibold">
                {formatEUR(lineTotalCents(product.priceCents, line.qty), lang)}
              </span>
              {!readOnly && (
                <button
                  onClick={() => remove(line.productId)}
                  className="text-sm text-terracotta underline"
                >
                  {t("cart.remove")}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-copper/20 p-4">
        <p className="text-sm text-brown/70">{t("cart.note")}</p>
        <p className="text-xl">
          {t("cart.total")}
          {lang === "fr" ? " : " : ": "}
          <strong className="text-terracotta" data-testid="cart-total">
            {formatEUR(totalCents, lang)}
          </strong>
        </p>
      </div>
    </div>
  );
}
