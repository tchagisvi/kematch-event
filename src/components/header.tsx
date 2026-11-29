"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "./cart-provider";
import { useLang } from "./lang-provider";
import { LangSwitcher } from "./lang-switcher";
import { ThemeToggle } from "./theme-toggle";
import type { MessageKey } from "@/lib/i18n";

const LINKS: { href: string; key: MessageKey }[] = [
  { href: "/boutique", key: "nav.shop" },
  { href: "/box", key: "nav.box" },
  { href: "/gateaux", key: "nav.cakes" },
  { href: "/evenements", key: "nav.events" },
  { href: "/suivi", key: "nav.track" },
  { href: "/contact", key: "nav.contact" },
];

export function Header() {
  const { t } = useLang();
  const { lines } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-copper/20 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          {/* Zoom on the "K" monogram of the official logo (the full logo is unreadable at this size). */}
          <span className="block h-14 w-14 overflow-hidden rounded-full border border-copper/30 bg-card">
            <Image
              src="/logo/kematch-event-logo.webp"
              alt="KEMATCH EVENT"
              width={112}
              height={112}
              priority
              className="h-full w-full origin-[50%_38%] scale-[1.9] object-cover"
            />
          </span>
          <span className="hidden flex-col leading-none sm:flex">
            <span className="font-serif text-xl font-bold tracking-wide text-terracotta">KEMATCH EVENT</span>
            <span className="mt-1 text-[10px] uppercase tracking-[0.25em] text-brown/70">{t("hero.slogan")}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm font-medium text-brown lg:flex">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-terracotta">
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/admin"
            aria-label={t("nav.admin")}
            title={t("nav.admin")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-copper/40 bg-card text-brown/70 hover:border-terracotta hover:text-terracotta"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
            </svg>
          </Link>
          <ThemeToggle />
          <LangSwitcher />
          <Link
            href="/panier"
            className="relative rounded-full border border-copper/40 bg-card px-3 py-2 text-sm hover:border-terracotta"
            aria-label={t("nav.cart")}
          >
            🛒<span className="ml-1 hidden sm:inline">{t("nav.cart")}</span>
            {lines.length > 0 && (
              <span className="absolute -right-2 -top-2 rounded-full bg-coral px-2 py-0.5 text-xs text-white">
                {lines.length}
              </span>
            )}
          </Link>
          <Link
            href="/devis"
            className="hidden rounded-full bg-terracotta px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-coral md:inline-block"
          >
            {t("nav.quote")}
          </Link>
          <button
            className="rounded-md border border-copper/40 px-3 py-2 text-sm lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            ☰ <span className="sr-only">{t("nav.menu")}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-copper/20 bg-ivory px-4 py-3 lg:hidden">
          <ul className="grid gap-1">
            {[...LINKS, { href: "/devis", key: "nav.quote" as MessageKey }, { href: "/admin", key: "nav.admin" as MessageKey }].map(
              (link) => (
                <li key={link.href}>
                  <Link href={link.href} onClick={() => setOpen(false)} className="block rounded-md px-2 py-2 hover:bg-peach/40">
                    {t(link.key)}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
      )}
    </header>
  );
}
