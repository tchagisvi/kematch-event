"use client";

import Image from "next/image";
import Link from "next/link";
import { whatsappUrl } from "@/lib/notify";
import { CONTACT_EMAIL, WHATSAPP_NUMBER, configuredSocialLinks } from "@/lib/social";
import { useLang } from "./lang-provider";
import { SocialIcon } from "./social-icon";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="mt-20 bg-[#5b3523] text-[#FAF7F2]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <Image src="/logo/kematch-event-logo.webp" alt="" width={48} height={48} className="h-12 w-12 rounded-full bg-[#FAF7F2] object-cover" />
            <p className="font-serif text-xl">KEMATCH EVENT</p>
          </div>
          <p className="mt-3 text-sm text-[#FAF7F2]/80">{t("footer.tagline")}</p>
          <p className="mt-1 text-sm italic text-peach">{t("hero.slogan")}</p>
          <p className="mt-5 text-sm font-semibold">{t("footer.follow")}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            <li>
              <a href={whatsappUrl(WHATSAPP_NUMBER, t("whatsapp.prefill"))} target="_blank" rel="noopener noreferrer"
                aria-label="WhatsApp" title="WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white hover:brightness-95">
                <SocialIcon id="whatsapp" />
              </a>
            </li>
            {configuredSocialLinks().map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF7F2]/30 text-[#FAF7F2] hover:border-peach hover:text-peach">
                  <SocialIcon id={s.id} />
                </a>
              </li>
            ))}
            <li>
              <Link href="/contact" aria-label={t("nav.contact")} title={t("nav.contact")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#FAF7F2]/30 text-lg hover:border-peach">
                ✉️
              </Link>
            </li>
          </ul>
          {CONTACT_EMAIL && <p className="mt-3 text-sm text-[#FAF7F2]/80"><a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-peach">{CONTACT_EMAIL}</a></p>}
        </div>
        <div>
          <p className="mb-3 font-serif text-lg">{t("footer.explore")}</p>
          <ul className="space-y-1 text-sm text-[#FAF7F2]/80">
            <li><Link href="/boutique" className="hover:text-peach">{t("nav.shop")}</Link></li>
            <li><Link href="/box" className="hover:text-peach">{t("nav.box")}</Link></li>
            <li><Link href="/gateaux" className="hover:text-peach">{t("nav.cakes")}</Link></li>
            <li><Link href="/evenements" className="hover:text-peach">{t("nav.events")}</Link></li>
            <li><Link href="/devis" className="hover:text-peach">{t("nav.quote")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-serif text-lg">{t("footer.help")}</p>
          <ul className="space-y-1 text-sm text-[#FAF7F2]/80">
            <li><Link href="/suivi" className="hover:text-peach">{t("nav.track")}</Link></li>
            <li><Link href="/a-propos" className="hover:text-peach">{t("nav.about")}</Link></li>
            <li><Link href="/contact" className="font-semibold hover:text-peach">✉️ {t("nav.contact")}</Link></li>
            <li><Link href="/infos/livraison" className="hover:text-peach">{t("footer.delivery")}</Link></li>
            <li><Link href="/infos/allergenes" className="hover:text-peach">{t("footer.allergens")}</Link></li>
            <li><Link href="/admin" className="hover:text-peach">⚙️ {t("nav.admin")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-serif text-lg">{t("footer.legal")}</p>
          <ul className="space-y-1 text-sm text-[#FAF7F2]/80">
            <li><Link href="/infos/mentions-legales" className="hover:text-peach">{t("footer.legal")}</Link></li>
            <li><Link href="/infos/cgv" className="hover:text-peach">{t("footer.terms")}</Link></li>
            <li><Link href="/infos/confidentialite" className="hover:text-peach">{t("footer.privacy")}</Link></li>
            <li><Link href="/infos/cookies" className="hover:text-peach">{t("footer.cookies")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[#FAF7F2]/15">
        <div className="mx-auto max-w-7xl space-y-1 px-4 py-5 text-xs text-[#FAF7F2]/60">
          <p>{t("footer.mvp")}</p>
          <p>{t("footer.illustrations")}</p>
        </div>
      </div>
    </footer>
  );
}
