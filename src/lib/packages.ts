import type { MessageKey } from "./i18n";
import type { PackageId } from "./quote";

/** What each event package includes — used by the comparison table. */
export const PACKAGE_ROWS: { label: MessageKey; included: PackageId[] }[] = [
  { label: "compare.bites", included: ["essentielle", "elegance", "prestige", "royal"] },
  { label: "service.drinks", included: ["essentielle", "elegance", "prestige", "royal"] },
  { label: "compare.delivery", included: ["essentielle", "elegance", "prestige", "royal"] },
  { label: "service.mocktailBar", included: ["elegance", "prestige", "royal"] },
  { label: "compare.tableDecoration", included: ["elegance", "prestige", "royal"] },
  { label: "compare.installation", included: ["elegance", "prestige", "royal"] },
  { label: "compare.cake", included: ["prestige", "royal"] },
  { label: "service.sweetTable", included: ["prestige", "royal"] },
  { label: "service.flowers", included: ["prestige", "royal"] },
  { label: "service.staff", included: ["prestige", "royal"] },
  { label: "compare.signature", included: ["royal"] },
  { label: "compare.fullDecoration", included: ["royal"] },
  { label: "compare.coordination", included: ["royal"] },
];
