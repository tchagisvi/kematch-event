"use client";

import Link from "next/link";
import { getProduct, getVariant } from "@/lib/catalogue";
import { lineKey, lineUnitCents, type CartLine } from "@/lib/cart";
import { formatEUR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";

function LineLabel({ line }: { line: CartLine }) {
  const { lang, t } = useLang();
  if (line.kind === "box") {
    return (
      <>
        <p className="font-medium">🎁 {t("box.label", { n: line.size })}</p>
        <p className="text-xs text-brown/60">
          {line.items.map((i) => `${getProduct(i.productId)?.name[lang]} ×${i.qty}`).join(", ")}
        </p>
        {line.message && <p className="text-xs italic text-copper">« {line.message} »</p>}
      </>
    );
  }
  const product = getProduct(line.productId);
  if (!product) return null;
  const variant = getVariant(product, line.variantId);
  return (
    <>
      <Link href={`/produits/${product.id}`} className="font-medium hover:text-terracotta">
        {product.emoji} {product.name[lang]} {variant && <span className="text-brown/60">({variant.label})</span>}
      </Link>
      <p className="text-xs text-brown/60">{t("product.min", { n: product.minQty })}</p>
    </>
  );
}

/** Cart lines, editable or read-only. */
export function CartLines({ readOnly = false }: { readOnly?: boolean }) {
  const { lines, update, remove } = useCart();
  const { lang, t } = useLang();

  return (
    <ul className="divide-y divide-copper/15">
      {lines.map((line) => {
        const key = lineKey(line);
        const unit = lineUnitCents(line) ?? 0;
        return (
          <li key={key} className="flex flex-wrap items-center gap-4 py-4">
            <div className="min-w-48 flex-1">
              <LineLabel line={line} />
              <p className="text-xs text-brown/60">{formatEUR(unit, lang)} × {line.qty}</p>
            </div>
            {readOnly ? (
              <span className="text-sm">× {line.qty}</span>
            ) : (
              <label className="text-sm">
                <span className="sr-only">{t("cart.qty")}</span>
                <input
                  type="number"
                  min={1}
                  key={line.qty}
                  defaultValue={line.qty}
                  onBlur={(e) => update(key, Number(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  className="w-24 rounded-lg border border-copper/40 px-3 py-2"
                />
              </label>
            )}
            <span className="w-24 text-right font-semibold">{formatEUR(unit * line.qty, lang)}</span>
            {!readOnly && (
              <button onClick={() => remove(key)} className="text-sm text-terracotta underline">{t("cart.remove")}</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
