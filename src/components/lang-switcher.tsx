"use client";

import { LANGS, LANG_LABELS, isLang } from "@/lib/i18n";
import { useLang } from "./lang-provider";

export function LangSwitcher() {
  const { lang, setLang, t } = useLang();
  return (
    <label className="flex items-center gap-1 text-sm">
      <span className="sr-only">{t("lang.label")}</span>
      <span aria-hidden="true">🌐</span>
      <select
        value={lang}
        onChange={(e) => isLang(e.target.value) && setLang(e.target.value)}
        className="rounded-md border border-copper/40 bg-white px-2 py-1"
      >
        {LANGS.map((code) => (
          <option key={code} value={code}>
            {code.toUpperCase()} — {LANG_LABELS[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
