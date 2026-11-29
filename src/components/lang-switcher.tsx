"use client";

import { useEffect, useRef, useState } from "react";
import { LANGS, LANG_LABELS, type Lang } from "@/lib/i18n";
import { Flag } from "./flag";
import { useLang } from "./lang-provider";

/** Accessible language menu with flags (a native <select> cannot display images). */
export function LangSwitcher() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Move focus to the active option when the menu is open.
  useEffect(() => {
    if (open) itemsRef.current[active]?.focus();
  }, [open, active]);

  const choose = (code: Lang) => {
    setLang(code);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") setOpen(false);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % LANGS.length);
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + LANGS.length) % LANGS.length);
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("lang.label")} : ${LANG_LABELS[lang]}`}
        onClick={() => {
          setActive(LANGS.indexOf(lang));
          setOpen((v) => !v);
        }}
        className="flex items-center gap-2 rounded-full border border-copper/40 bg-white px-3 py-2 text-sm hover:border-terracotta"
      >
        <Flag lang={lang} />
        <span className="hidden sm:inline">{LANG_LABELS[lang]}</span>
        <span className="text-xs text-brown/60" aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={t("lang.label")}
          className="absolute right-0 z-40 mt-2 w-48 overflow-hidden rounded-2xl border border-copper/20 bg-white py-1 shadow-xl"
        >
          {LANGS.map((code, i) => (
            <li key={code} role="presentation">
              <button
                ref={(el) => {
                  itemsRef.current[i] = el;
                }}
                type="button"
                role="option"
                aria-selected={lang === code}
                onClick={() => choose(code)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm outline-none hover:bg-peach/30 focus:bg-peach/40 ${
                  lang === code ? "font-semibold text-terracotta" : "text-brown"
                }`}
              >
                <Flag lang={code} />
                <span className="flex-1">{LANG_LABELS[code]}</span>
                {lang === code && <span aria-hidden="true">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
