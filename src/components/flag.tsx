import type { Lang } from "@/lib/i18n";

/**
 * Inline SVG flags (emoji flags are not rendered on Windows, which shows "FR", "GB"…).
 * fr → France, en → United Kingdom, nl → Netherlands, es → Spain, zh → China.
 */
export function Flag({ lang, className = "h-4 w-6" }: { lang: Lang; className?: string }) {
  const common = { className: `${className} shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.12)]`, "aria-hidden": true, focusable: false } as const;
  switch (lang) {
    case "fr":
      return (
        <svg viewBox="0 0 3 2" {...common}>
          <rect width="1" height="2" fill="#002395" />
          <rect x="1" width="1" height="2" fill="#FFFFFF" />
          <rect x="2" width="1" height="2" fill="#ED2939" />
        </svg>
      );
    case "nl":
      return (
        <svg viewBox="0 0 3 2" {...common}>
          <rect width="3" height="2" fill="#21468B" />
          <rect width="3" height="1.333" fill="#FFFFFF" />
          <rect width="3" height="0.667" fill="#AE1C28" />
        </svg>
      );
    case "es":
      return (
        <svg viewBox="0 0 3 2" {...common}>
          <rect width="3" height="2" fill="#AA151B" />
          <rect y="0.5" width="3" height="1" fill="#F1BF00" />
        </svg>
      );
    case "zh":
      return (
        <svg viewBox="0 0 30 20" {...common}>
          <rect width="30" height="20" fill="#EE1C25" />
          <g fill="#FFFF00">
            <polygon points="5,2 5.9,4.8 8.8,4.8 6.5,6.5 7.4,9.3 5,7.6 2.6,9.3 3.5,6.5 1.2,4.8 4.1,4.8" />
            <circle cx="10" cy="2" r="0.9" />
            <circle cx="12" cy="4" r="0.9" />
            <circle cx="12" cy="7" r="0.9" />
            <circle cx="10" cy="9" r="0.9" />
          </g>
        </svg>
      );
    case "en":
    default:
      return (
        <svg viewBox="0 0 60 30" {...common}>
          <clipPath id="uk-clip">
            <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
          </clipPath>
          <rect width="60" height="30" fill="#012169" />
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#uk-clip)" stroke="#C8102E" strokeWidth="4" />
          <path d="M30,0 v30 M0,15 h60" stroke="#FFFFFF" strokeWidth="10" />
          <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
        </svg>
      );
  }
}
