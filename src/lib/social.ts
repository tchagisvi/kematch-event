/**
 * Social and contact links, configured with environment variables (Vercel → Settings → Environment
 * Variables, type "Config"). A network without a URL is simply not shown — we never invent accounts.
 */
export const SOCIAL_LINKS = [
  { id: "facebook", label: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "" },
  { id: "instagram", label: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "" },
  { id: "tiktok", label: "TikTok", url: process.env.NEXT_PUBLIC_TIKTOK_URL ?? "" },
] as const;

export type SocialId = (typeof SOCIAL_LINKS)[number]["id"] | "whatsapp";

export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export function configuredSocialLinks() {
  return SOCIAL_LINKS.filter((s) => /^https:\/\//.test(s.url));
}
