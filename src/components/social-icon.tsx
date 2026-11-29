import type { SocialId } from "@/lib/social";

/** Simple monochrome brand glyphs (currentColor). */
export function SocialIcon({ id, className = "h-5 w-5" }: { id: SocialId; className?: string }) {
  const common = { className, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true, focusable: false } as const;
  switch (id) {
    case "facebook":
      return (
        <svg {...common}>
          <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" />
        </svg>
      );
    case "instagram":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...common}>
          <path d="M16.6 3c.4 2.2 1.8 3.6 4 3.8v3.1c-1.5.1-2.8-.4-4-1.2v6.1c0 3.4-2.6 5.7-5.7 5.7-3.2 0-5.6-2.5-5.6-5.5 0-3.5 3-6 6.5-5.5v3.2c-1.5-.4-3.2.6-3.2 2.3 0 1.4 1.1 2.4 2.4 2.4 1.5 0 2.4-1 2.4-2.6V3h3.2z" />
        </svg>
      );
    case "snapchat":
      return (
        <svg {...common}>
          <path d="M12 2.5c2.9 0 5 2.2 5 5.2v2.1c.4.2.9.1 1.3-.1.5-.2 1 .3.8.8-.2.6-1.2.9-1.9 1.2-.3.1-.4.4-.3.7.6 1.6 1.9 3 3.6 3.5.4.1.4.6.1.8-.6.4-1.5.5-2.2.7-.2.4-.2 1-.6 1.1-.6.1-1.4-.3-2.3-.1-1.2.2-2 1.6-3.5 1.6s-2.3-1.4-3.5-1.6c-.9-.2-1.7.2-2.3.1-.4-.1-.4-.7-.6-1.1-.7-.2-1.6-.3-2.2-.7-.3-.2-.3-.7.1-.8 1.7-.5 3-1.9 3.6-3.5.1-.3 0-.6-.3-.7-.7-.3-1.7-.6-1.9-1.2-.2-.5.3-1 .8-.8.4.2.9.3 1.3.1V7.7c0-3 2.1-5.2 5-5.2z" />
        </svg>
      );
    case "whatsapp":
    default:
      return (
        <svg {...common}>
          <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.6-.3z" />
        </svg>
      );
  }
}
