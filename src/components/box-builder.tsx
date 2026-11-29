"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BOX_CATEGORIES, PRODUCTS, isOrderable, type Category } from "@/lib/catalogue";
import {
  BOX_PACKAGING_CENTS,
  BOX_SIZES,
  boxDiscountPercent,
  boxPieceCount,
  boxPriceCents,
  validateBox,
  type BoxItem,
  type BoxSize,
} from "@/lib/box";
import { formatEUR } from "@/lib/money";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";

export function BoxBuilder() {
  const { lang, t } = useLang();
  const { addBox } = useCart();
  const [size, setSize] = useState<BoxSize>(24);
  const [items, setItems] = useState<BoxItem[]>([]);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<Category>("sweet");
  const [added, setAdded] = useState(false);

  const choices = PRODUCTS.filter((p) => BOX_CATEGORIES.includes(p.category) && isOrderable(p));
  const count = boxPieceCount(items);
  const remaining = size - count;
  const valid = validateBox(size, items) === null;
  const piecesCents = items.reduce((s, i) => s + (choices.find((p) => p.id === i.productId)?.priceCents ?? 0) * i.qty, 0);
  const price = useMemo(() => (valid ? boxPriceCents(size, items) : undefined), [valid, size, items]);

  const qtyOf = (id: string) => items.find((i) => i.productId === id)?.qty ?? 0;
  const change = (id: string, delta: number) => {
    setAdded(false);
    setItems((prev) => {
      const current = prev.find((i) => i.productId === id)?.qty ?? 0;
      const next = Math.max(0, current + delta);
      const others = prev.filter((i) => i.productId !== id);
      return next === 0 ? others : [...others, { productId: id, qty: next }].sort((a, b) => a.productId.localeCompare(b.productId));
    });
  };
  const autofill = () => {
    setAdded(false);
    setItems((prev) => {
      let left = size - boxPieceCount(prev);
      if (left <= 0) return prev;
      const next = prev.map((i) => ({ ...i }));
      const picks = choices.filter((p) => p.tags.includes("bestseller") || p.featured);
      const pool = picks.length ? picks : choices;
      let idx = 0;
      while (left > 0) {
        const product = pool[idx % pool.length];
        const step = Math.min(left, size >= 60 ? 6 : 2);
        const existing = next.find((i) => i.productId === product.id);
        if (existing) existing.qty += step;
        else next.push({ productId: product.id, qty: step });
        left -= step;
        idx++;
      }
      return next;
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="font-serif text-5xl text-terracotta">{t("box.title")}</h1>
      <p className="mt-2 max-w-3xl text-brown/75">{t("box.intro")}</p>

      <fieldset className="mt-8">
        <legend className="mb-3 font-medium">{t("box.size")}</legend>
        <div className="flex flex-wrap gap-2">
          {BOX_SIZES.map((s) => (
            <button
              key={s}
              aria-pressed={size === s}
              onClick={() => {
                setSize(s);
                setAdded(false);
              }}
              className={`rounded-2xl border px-5 py-3 text-sm ${size === s ? "border-terracotta bg-terracotta text-white shadow" : "border-copper/40 bg-white hover:border-terracotta"}`}
            >
              🎁 {t("box.pieces", { n: s })}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" className="flex gap-2">
              {BOX_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  role="tab"
                  aria-selected={tab === cat}
                  onClick={() => setTab(cat)}
                  className={`rounded-full border px-4 py-2 text-sm ${tab === cat ? "border-coral bg-coral text-white" : "border-copper/40 bg-white"}`}
                >
                  {t(`cat.${cat}`)}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={autofill} className="rounded-full border border-copper/40 bg-white px-4 py-2 text-sm hover:border-terracotta">✨ {t("box.autofill")}</button>
              <button onClick={() => setItems([])} className="rounded-full px-4 py-2 text-sm text-terracotta underline">{t("box.clear")}</button>
            </div>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {choices
              .filter((p) => p.category === tab)
              .map((p) => {
                const q = qtyOf(p.id);
                return (
                  <li key={p.id} className={`flex items-center gap-3 rounded-2xl border bg-white p-3 ${q ? "border-coral" : "border-copper/15"}`}>
                    <span className="text-3xl" aria-hidden="true">{p.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name[lang]}</p>
                      <p className="text-xs text-brown/60">{formatEUR(p.priceCents, lang)} {t(`unit.${p.unit}`)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => change(p.id, -1)} disabled={!q} className="h-8 w-8 rounded-full border border-copper/40 disabled:opacity-30" aria-label={`− ${p.name[lang]}`}>−</button>
                      <span className="w-8 text-center text-sm font-semibold">{q}</span>
                      <button onClick={() => change(p.id, 1)} disabled={remaining <= 0} className="h-8 w-8 rounded-full bg-terracotta text-white disabled:opacity-30" aria-label={`+ ${p.name[lang]}`}>+</button>
                    </div>
                  </li>
                );
              })}
          </ul>
        </div>

        <aside className="h-fit rounded-3xl border border-copper/20 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <p className="font-serif text-2xl text-terracotta">{t("box.label", { n: size })}</p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-peach/40" role="progressbar" aria-valuemin={0} aria-valuemax={size} aria-valuenow={count}>
            <div className={`h-full transition-all ${remaining < 0 ? "bg-terracotta" : "bg-coral"}`} style={{ width: `${Math.min(100, (count / size) * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm" aria-live="polite">
            {t("box.chosen", { n: count, total: size })} ·{" "}
            {remaining > 0 ? t("box.remaining", { n: remaining }) : remaining < 0 ? t("box.over", { n: -remaining }) : t("box.full")}
          </p>
          {items.length > 0 && (
            <ul className="mt-4 max-h-48 space-y-1 overflow-auto text-sm">
              {items.map((i) => (
                <li key={i.productId} className="flex justify-between gap-2">
                  <span className="truncate">{choices.find((p) => p.id === i.productId)?.name[lang]}</span>
                  <span>×{i.qty}</span>
                </li>
              ))}
            </ul>
          )}
          <dl className="mt-4 space-y-1 border-t border-copper/15 pt-4 text-sm">
            <div className="flex justify-between"><dt>{t("box.pick")}</dt><dd>{formatEUR(piecesCents, lang)}</dd></div>
            {boxDiscountPercent(size) > 0 && (
              <div className="flex justify-between text-terracotta">
                <dt>{t("box.discount", { n: boxDiscountPercent(size) })}</dt>
                <dd>−{formatEUR(Math.round((piecesCents * boxDiscountPercent(size)) / 100), lang)}</dd>
              </div>
            )}
            <div className="flex justify-between"><dt>{t("box.packaging")}</dt><dd>{formatEUR(BOX_PACKAGING_CENTS[size], lang)}</dd></div>
            <div className="flex justify-between text-lg font-semibold">
              <dt>{t("box.price")}</dt>
              <dd className="text-terracotta">{price !== undefined ? formatEUR(price, lang) : "—"}</dd>
            </div>
          </dl>
          <label className="mt-4 block text-sm">
            {t("box.message")}
            <input value={message} maxLength={200} onChange={(e) => setMessage(e.target.value)} placeholder={t("box.messagePlaceholder")} className="mt-1 w-full rounded-lg border border-copper/40 px-3 py-2" />
          </label>
          <button
            disabled={!valid}
            onClick={() => {
              addBox({ id: Math.random().toString(36).slice(2, 10), size, items, message: message.trim() || undefined });
              setAdded(true);
              setItems([]);
              setMessage("");
            }}
            className="mt-4 w-full rounded-full bg-terracotta px-6 py-3 font-medium text-white hover:bg-coral disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t("box.add")}
          </button>
          {added && (
            <p className="mt-3 text-center text-sm" role="status">
              {t("box.added")} · <Link href="/panier" className="text-terracotta underline">{t("nav.cart")} →</Link>
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
