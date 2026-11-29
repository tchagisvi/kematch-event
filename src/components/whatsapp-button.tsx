"use client";

import { usePathname } from "next/navigation";
import { whatsappUrl } from "@/lib/notify";
import { WHATSAPP_NUMBER } from "@/lib/social";
import { useLang } from "./lang-provider";
import { SocialIcon } from "./social-icon";

/** Floating WhatsApp button, bottom-right on every public page (hidden in the admin area). */
export function WhatsAppButton() {
  const { t } = useLang();
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return (
    <a
      href={whatsappUrl(WHATSAPP_NUMBER, t("whatsapp.prefill"))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("whatsapp.button")}
      title={t("whatsapp.button")}
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#25D366] p-4 text-white shadow-xl shadow-black/20 transition hover:scale-105 hover:brightness-95 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
    >
      <SocialIcon id="whatsapp" className="h-7 w-7" />
      <span className="hidden pr-1 text-sm font-semibold sm:group-hover:inline">{t("whatsapp.button")}</span>
    </a>
  );
}
