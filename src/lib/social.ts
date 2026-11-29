/**
 * Social and contact links. The official KEMATCH EVENT accounts are the defaults; each one can be
 * overridden with an environment variable (Vercel → Settings → Environment Variables, type "Config").
 * A network without a URL is simply not shown — we never invent accounts.
 */
export const SOCIAL_LINKS = [
  { id: "facebook", label: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL || "" },
  { id: "instagram", label: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/kematchevent" },
  { id: "tiktok", label: "TikTok", url: process.env.NEXT_PUBLIC_TIKTOK_URL || "https://www.tiktok.com/@royalcake_eventbykmc" },
  { id: "snapchat", label: "Snapchat", url: process.env.NEXT_PUBLIC_SNAPCHAT_URL || "https://www.snapchat.com/add/kematchevent" },
] as const;

export type SocialId = (typeof SOCIAL_LINKS)[number]["id"] | "whatsapp";

export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export function configuredSocialLinks() {
  return SOCIAL_LINKS.filter((s) => /^https:\/\//.test(s.url));
}
