"use client";

import Link from "next/link";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";
import { LangSwitcher } from "./lang-switcher";

export function Header() {
  const { t } = useLang();
  const { lines } = useCart();
  return (
    <header className="sticky top-0 z-20 border-b border-copper/20 bg-ivory/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex flex-col leading-none">
          <span className="font-serif text-2xl font-bold tracking-wide text-terracotta">
            KEMATCH <span className="text-copper">EVENT</span>
          </span>
          <span className="text-[11px] uppercase tracking-[0.2em] text-brown/70">
            {t("hero.slogan")}
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-brown">
          <Link href="/#catalogue" className="hover:text-terracotta">
            {t("nav.catalogue")}
          </Link>
          <Link href="/panier" className="hover:text-terracotta">
            {t("nav.cart")}
            {lines.length > 0 && (
              <span className="ml-1 rounded-full bg-coral px-2 py-0.5 text-xs text-white">
                {lines.length}
              </span>
            )}
          </Link>
          <Link href="/devis" className="rounded-full bg-terracotta px-4 py-2 text-white hover:bg-coral">
            {t("nav.quote")}
          </Link>
          <LangSwitcher />
        </nav>
      </div>
    </header>
  );
}
