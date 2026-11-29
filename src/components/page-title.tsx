"use client";

import type { MessageKey } from "@/lib/i18n";
import { useLang } from "./lang-provider";

export function PageTitle({ title, intro, center }: { title: MessageKey; intro?: MessageKey; center?: boolean }) {
  const { t } = useLang();
  return (
    <div className={`mb-10 ${center ? "text-center" : ""}`}>
      <h1 className="font-serif text-5xl text-terracotta">{t(title)}</h1>
      {intro && <p className={`mt-3 max-w-3xl text-brown/75 ${center ? "mx-auto" : ""}`}>{t(intro)}</p>}
    </div>
  );
}
