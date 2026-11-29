"use client";

import { QuoteForm } from "./quote-form";
import { useLang } from "./lang-provider";

export function QuotePage() {
  const { t } = useLang();
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-serif text-4xl text-terracotta">{t("quote.title")}</h1>
      <p className="mb-8 mt-2 text-brown/80">{t("quote.intro")}</p>
      <QuoteForm />
    </section>
  );
}
