import type { MessageKey } from "./i18n";
import type { CakeType, PackageId, Service } from "./quote";

/**
 * Indicative pricing used to estimate a quote request. All amounts are integer cents, VAT included.
 * These are DEMO values to be adjusted by KEMATCH EVENT: change them here, nowhere else.
 */
export const PRICING = {
  /** Package price per guest (food, drinks and services listed in PACKAGE_INCLUDES). */
  packagePerGuest: { essentielle: 1800, elegance: 2800, prestige: 4200, royal: 6000 } as Record<PackageId, number>,
  /** Service sold on its own: price per guest + fixed set-up fee. */
  service: {
    sweets: { perGuest: 570, fixed: 0 }, // ≈ 3 pieces per guest
    savory: { perGuest: 960, fixed: 0 }, // ≈ 4 pieces per guest
    drinks: { perGuest: 450, fixed: 0 }, // ≈ 0.5 L per guest
    mocktailBar: { perGuest: 750, fixed: 8000 },
    cocktailBar: { perGuest: 1275, fixed: 12000 },
    sweetTable: { perGuest: 100, fixed: 25000 },
    decoration: { perGuest: 400, fixed: 35000 },
    flowers: { perGuest: 200, fixed: 15000 },
  } as Record<Exclude<Service, "cake" | "staff">, { perGuest: number; fixed: number }>,
  /** One server for every 25 guests, for a 6-hour reception. */
  staff: { guestsPerServer: 25, perServer: 18000 },
  /** Cake price per serving, by type (bento cakes have a fixed price). */
  cakePerServing: { wedding: 650, layer: 450, birthday: 400, baptism: 450, number: 500, bento: 0, corporate: 400 } as Record<CakeType, number>,
  bentoCake: 3500,
  cakeFrosting: { buttercream: 0, fondant: 100, ganache: 50, naked: -50, whippedCream: -30 } as Record<string, number>,
  cakeExtraTier: 2500,
  cakeFlowers: 4000,
  cakeRoyalStylePercent: 15,
  /** Cake estimated without configuration: per guest. */
  cakeDefaultPerGuest: 450,
  installation: 12000,
  logistics: 7500,
  /** Range shown to the customer around the estimate. */
  rangeLowPercent: 10,
  rangeHighPercent: 15,
  depositPercent: 30,
};

/** What each package already covers (those services are not billed twice). */
export const PACKAGE_INCLUDES: Record<PackageId, Service[]> = {
  essentielle: ["sweets", "savory", "drinks"],
  elegance: ["sweets", "savory", "drinks", "mocktailBar", "decoration"],
  prestige: ["sweets", "savory", "drinks", "mocktailBar", "decoration", "cake", "sweetTable", "flowers", "staff"],
  royal: ["sweets", "savory", "drinks", "mocktailBar", "decoration", "cake", "sweetTable", "flowers", "staff"],
};
const PACKAGE_INSTALLATION: PackageId[] = ["elegance", "prestige", "royal"];
/** Prestige includes a cake of up to 3 tiers; Royal any cake. */
const PACKAGE_CAKE_MAX_TIERS: Partial<Record<PackageId, number>> = { prestige: 3, royal: 99 };

export interface EstimateLine {
  /** Stable id, e.g. "package", "service:decoration", "cake". */
  id: string;
  /** Translated label (customer view) … */
  labelKey?: MessageKey;
  labelVars?: Record<string, string | number>;
  /** … or free text (lines written by the admin). */
  label?: string;
  /** Short explanation of the calculation, in French (admin and summary). */
  detail?: string;
  amountCents: number;
  included?: boolean;
}

export interface Estimate {
  lines: EstimateLine[];
  totalCents: number;
  lowCents: number;
  highCents: number;
  depositCents: number;
}

export interface EstimateInput {
  guests: number;
  packageId?: PackageId;
  services: Service[];
  installation: boolean;
  cake?: {
    type: CakeType;
    servings: number;
    tiers: number;
    frosting: string;
    style: string;
    flowers: boolean;
  };
  catalogueCents: number;
}

const eur = (cents: number) => `${(cents / 100).toFixed(2).replace(".", ",")} €`;

export function cakePriceCents(cake: NonNullable<EstimateInput["cake"]>): number {
  if (cake.type === "bento") return PRICING.bentoCake;
  const perServing = PRICING.cakePerServing[cake.type] + (PRICING.cakeFrosting[cake.frosting] ?? 0);
  let total = perServing * cake.servings + Math.max(0, cake.tiers - 1) * PRICING.cakeExtraTier;
  if (cake.flowers) total += PRICING.cakeFlowers;
  if (cake.style === "royal") total = Math.round((total * (100 + PRICING.cakeRoyalStylePercent)) / 100);
  return total;
}

/** Builds the detailed estimate of a quote request. Pure function, shared by the form, the API and the admin. */
export function estimateQuote(input: EstimateInput): Estimate {
  const guests = Math.max(0, Math.round(input.guests || 0));
  const lines: EstimateLine[] = [];
  const included = new Set<Service>(input.packageId ? PACKAGE_INCLUDES[input.packageId] : []);

  if (input.packageId) {
    const per = PRICING.packagePerGuest[input.packageId];
    lines.push({
      id: "package",
      labelKey: `package.${input.packageId}`,
      detail: `${guests} invités × ${eur(per)}`,
      labelVars: {},
      amountCents: per * guests,
    });
  }

  const services = [...new Set(input.services)];
  for (const s of services) {
    if (s === "cake") continue; // priced below
    if (included.has(s)) {
      lines.push({ id: `service:${s}`, labelKey: `service.${s}`, detail: "inclus dans la formule", amountCents: 0, included: true });
      continue;
    }
    if (s === "staff") {
      const servers = Math.max(1, Math.ceil(guests / PRICING.staff.guestsPerServer));
      lines.push({ id: "service:staff", labelKey: "service.staff", detail: `${servers} serveur(s) × ${eur(PRICING.staff.perServer)}`, amountCents: servers * PRICING.staff.perServer });
      continue;
    }
    const rule = PRICING.service[s];
    const amount = rule.perGuest * guests + rule.fixed;
    lines.push({
      id: `service:${s}`,
      labelKey: `service.${s}`,
      detail: `${guests} × ${eur(rule.perGuest)}${rule.fixed ? ` + ${eur(rule.fixed)} de mise en place` : ""}`,
      amountCents: amount,
    });
  }

  const wantsCake = Boolean(input.cake) || services.includes("cake");
  if (wantsCake) {
    const maxTiers = input.packageId ? PACKAGE_CAKE_MAX_TIERS[input.packageId] : undefined;
    if (input.cake) {
      const price = cakePriceCents(input.cake);
      const detail = `${input.cake.servings} parts, ${input.cake.tiers} étage(s)`;
      if (maxTiers !== undefined) {
        const extraTiers = Math.max(0, input.cake.tiers - maxTiers);
        lines.push({ id: "cake", labelKey: "est.cake", detail: `${detail} — inclus dans la formule`, amountCents: 0, included: true });
        if (extraTiers > 0) {
          lines.push({ id: "cake:extra", labelKey: "est.cakeExtra", detail: `${extraTiers} × ${eur(PRICING.cakeExtraTier)}`, amountCents: extraTiers * PRICING.cakeExtraTier });
        }
      } else {
        lines.push({ id: "cake", labelKey: "est.cake", detail, amountCents: price });
      }
    } else if (maxTiers !== undefined) {
      lines.push({ id: "cake", labelKey: "est.cake", detail: "inclus dans la formule", amountCents: 0, included: true });
    } else {
      lines.push({ id: "cake", labelKey: "est.cake", detail: `estimation : ${guests} parts × ${eur(PRICING.cakeDefaultPerGuest)}`, amountCents: guests * PRICING.cakeDefaultPerGuest });
    }
  }

  if (input.catalogueCents > 0) {
    lines.push({ id: "catalogue", labelKey: "est.catalogue", detail: "articles du panier", amountCents: input.catalogueCents });
  }

  if (input.installation) {
    const inPackage = input.packageId ? PACKAGE_INSTALLATION.includes(input.packageId) : false;
    lines.push({ id: "installation", labelKey: "est.installation", detail: inPackage ? "inclus dans la formule" : undefined, amountCents: inPackage ? 0 : PRICING.installation, included: inPackage });
  }

  if (lines.some((l) => l.amountCents > 0)) {
    lines.push({ id: "logistics", labelKey: "est.logistics", detail: "transport du matériel et des préparations", amountCents: PRICING.logistics });
  }

  const totalCents = lines.reduce((s, l) => s + l.amountCents, 0);
  return {
    lines,
    totalCents,
    lowCents: Math.round((totalCents * (100 - PRICING.rangeLowPercent)) / 100),
    highCents: Math.round((totalCents * (100 + PRICING.rangeHighPercent)) / 100),
    depositCents: Math.round((totalCents * PRICING.depositPercent) / 100),
  };
}

/** Lines of the final quote written by the admin (free text labels, French). */
export interface QuoteLine {
  label: string;
  detail?: string;
  amountCents: number;
}

export function sumLines(lines: { amountCents: number }[]): number {
  return lines.reduce((s, l) => s + l.amountCents, 0);
}
