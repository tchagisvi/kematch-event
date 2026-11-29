"use client";

import { useEffect, useState } from "react";
import { THEME_KEY } from "@/lib/theme";
import { useLang } from "./lang-provider";

export function ThemeToggle() {
  const { t } = useLang();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the class set by the init script
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      /* private mode: keep the choice for this page only */
    }
  };

  const label = dark ? t("theme.light") : t("theme.dark");
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={dark}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-copper/40 bg-card text-lg hover:border-terracotta"
    >
      <span aria-hidden="true">{dark ? "☀️" : "🌙"}</span>
    </button>
  );
}
