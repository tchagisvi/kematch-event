"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { whatsappUrl } from "@/lib/notify";
import { WHATSAPP_NUMBER, configuredSocialLinks } from "@/lib/social";
import { useLang } from "./lang-provider";
import { SocialButton } from "./social-button";

/**
 * Floating social buttons, bottom-right on every public page (hidden in the admin area).
 * WhatsApp is always visible; the other networks are stacked above it on larger screens and
 * open with a "+" toggle on phones to keep the screen clear.
 */
export function WhatsAppButton() {
  const { t } = useLang();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  if (pathname?.startsWith("/admin")) return null;
  const socials = configuredSocialLinks();

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-center gap-3">
      {socials.length > 0 && (
        <>
          <ul id="floating-socials" className={`${open ? "flex" : "hidden"} flex-col items-center gap-3 sm:flex`}>
            {socials.map((s) => (
              <li key={s.id}>
                <SocialButton id={s.id} href={s.url} label={s.label} size="md" className="shadow-lg shadow-black/25" />
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="floating-socials"
            aria-label={open ? t("social.hide") : t("social.show")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-brown text-xl text-ivory shadow-lg sm:hidden"
          >
            <span aria-hidden="true" className={`transition ${open ? "rotate-45" : ""}`}>+</span>
          </button>
        </>
      )}
      <SocialButton
        id="whatsapp"
        href={whatsappUrl(WHATSAPP_NUMBER, t("whatsapp.prefill"))}
        label={t("whatsapp.button")}
        size="lg"
        className="shadow-xl shadow-black/25"
      />
    </div>
  );
}
