"use client";

import { useState } from "react";
import { useLang } from "./lang-provider";

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

/**
 * "mailto:" links only work when a desktop mail app is configured (often not the case on Windows).
 * We offer webmail compose links (Gmail, Outlook) and a copy-to-clipboard fallback.
 */
export function EmailOptions({ subject, body }: { subject: string; body: string }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const s = encodeURIComponent(subject);
  const b = encodeURIComponent(body);
  const to = encodeURIComponent(CONTACT_EMAIL);

  const links = [
    { label: "Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${s}&body=${b}` },
    { label: "Outlook", href: `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${s}&body=${b}` },
  ];

  const copy = async () => {
    const text = `${CONTACT_EMAIL ? `${CONTACT_EMAIL}\n` : ""}${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="mt-5 rounded-2xl border border-copper/20 bg-ivory p-4">
      <p className="text-sm font-medium">✉️ {t("email.choose")}</p>
      {CONTACT_EMAIL && <p className="mt-1 text-xs text-brown/60">{CONTACT_EMAIL}</p>}
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
            className="rounded-full border border-copper/40 bg-card px-4 py-2 text-sm hover:border-terracotta">
            {l.label}
          </a>
        ))}
        <a href={`mailto:${CONTACT_EMAIL}?subject=${s}&body=${b}`} className="rounded-full border border-copper/40 bg-card px-4 py-2 text-sm hover:border-terracotta">
          {t("email.app")}
        </a>
        <button type="button" onClick={copy} className="rounded-full border border-terracotta px-4 py-2 text-sm text-terracotta">
          {copied ? t("email.copied") : t("email.copy")}
        </button>
      </div>
      <p className="mt-2 text-xs text-brown/60">{t("email.help")}</p>
    </div>
  );
}
