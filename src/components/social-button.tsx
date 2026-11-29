import type { SocialId } from "@/lib/social";
import { SocialIcon } from "./social-icon";

/** Official brand background of each network. */
const BRAND_BG: Record<SocialId, string> = {
  whatsapp: "bg-[#25D366] text-white",
  facebook: "bg-[#1877F2] text-white",
  instagram:
    "bg-[radial-gradient(circle_at_30%_107%,#fdf497_0%,#fdf497_5%,#fd5949_45%,#d6249f_60%,#285AEB_90%)] text-white",
  tiktok: "bg-[#010101] text-white",
  snapchat: "bg-[#FFFC00] text-black",
};

const SIZES = { sm: "h-10 w-10", md: "h-11 w-11", lg: "h-14 w-14" } as const;
const ICON_SIZES = { sm: "h-5 w-5", md: "h-6 w-6", lg: "h-8 w-8" } as const;

function BrandGlyph({ id, size }: { id: SocialId; size: keyof typeof ICON_SIZES }) {
  const cls = ICON_SIZES[size];
  if (id === "tiktok") {
    // TikTok's logo: white note with a cyan and a red shadow.
    return (
      <span className={`relative ${cls}`} aria-hidden="true">
        <SocialIcon id="tiktok" className={`absolute inset-0 ${cls} -translate-x-[1.5px] -translate-y-[1px] text-[#25F4EE]`} />
        <SocialIcon id="tiktok" className={`absolute inset-0 ${cls} translate-x-[1.5px] translate-y-[1px] text-[#FE2C55]`} />
        <SocialIcon id="tiktok" className={`absolute inset-0 ${cls} text-white`} />
      </span>
    );
  }
  if (id === "snapchat") {
    // Snapchat's logo: white ghost with a black outline on yellow.
    return (
      <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
        <path
          fill="#FFFFFF"
          stroke="#000000"
          strokeWidth="1.3"
          strokeLinejoin="round"
          d="M12 2.5c2.9 0 5 2.2 5 5.2v2.1c.4.2.9.1 1.3-.1.5-.2 1 .3.8.8-.2.6-1.2.9-1.9 1.2-.3.1-.4.4-.3.7.6 1.6 1.9 3 3.6 3.5.4.1.4.6.1.8-.6.4-1.5.5-2.2.7-.2.4-.2 1-.6 1.1-.6.1-1.4-.3-2.3-.1-1.2.2-2 1.6-3.5 1.6s-2.3-1.4-3.5-1.6c-.9-.2-1.7.2-2.3.1-.4-.1-.4-.7-.6-1.1-.7-.2-1.6-.3-2.2-.7-.3-.2-.3-.7.1-.8 1.7-.5 3-1.9 3.6-3.5.1-.3 0-.6-.3-.7-.7-.3-1.7-.6-1.9-1.2-.2-.5.3-1 .8-.8.4.2.9.3 1.3.1V7.7c0-3 2.1-5.2 5-5.2z"
        />
      </svg>
    );
  }
  return <SocialIcon id={id} className={cls} />;
}

/** Round link in the network's brand colours. */
export function SocialButton({
  id,
  href,
  label,
  size = "sm",
  className = "",
}: {
  id: SocialId;
  href: string;
  label: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`flex shrink-0 items-center justify-center rounded-full shadow-sm transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-peach ${SIZES[size]} ${BRAND_BG[id]} ${className}`}
    >
      <BrandGlyph id={id} size={size} />
    </a>
  );
}
