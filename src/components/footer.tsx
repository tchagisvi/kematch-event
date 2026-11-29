"use client";

import { useLang } from "./lang-provider";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="mt-16 border-t border-copper/20 bg-brown text-ivory">
      <div className="mx-auto max-w-6xl space-y-1 px-4 py-8 text-sm">
        <p className="font-serif text-lg">KEMATCH EVENT — {t("hero.slogan")}</p>
        <p className="text-ivory/80">{t("footer.mvp")}</p>
        <p className="text-ivory/60">{t("footer.illustrations")}</p>
      </div>
    </footer>
  );
}
