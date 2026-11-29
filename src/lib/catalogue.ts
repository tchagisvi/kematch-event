import type { Lang } from "./i18n";
import { PRODUCTS } from "./catalogue-data";

export type Localized = Record<Lang, string>;

export const CATEGORIES = ["sweet", "savory", "mocktail", "signature", "drink", "cocktail"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Categories that can be put in a gourmet box. */
export const BOX_CATEGORIES: readonly Category[] = ["sweet", "savory"];

export type Unit = "piece" | "glass" | "bottle";

export const TAGS = ["vegetarian", "meat", "fish", "chocolate", "fruity", "spicy", "bestseller"] as const;
export type Tag = (typeof TAGS)[number];

export const COLORS = ["red", "pink", "orange", "yellow", "green", "blue", "purple", "white", "brown"] as const;
export type Color = (typeof COLORS)[number];

export interface Variant {
  id: string; // e.g. "250ml", "1l"
  label: string; // e.g. "250 ml", "1 L"
  priceCents: number;
}

export interface Product {
  id: string; // kebab-case, unique
  category: Category;
  /** Illustration only — not a photo of a real KEMATCH product. */
  emoji: string;
  /** Optional photo in /public/images/products (shown as an illustration until validated). */
  image?: string;
  name: Localized;
  description: Localized;
  /** Indicative price per unit, integer cents (EUR). For products with variants: price of the cheapest variant. */
  priceCents: number;
  unit: Unit;
  minQty: number;
  variants?: Variant[];
  tags: Tag[];
  colors: Color[];
  alcoholic: boolean;
  /** Alcohol by volume in %, alcoholic products only. */
  abv?: number;
  featured: boolean;
  /** Minimum preparation time in days. */
  leadTimeDays: number;
}

export { PRODUCTS };

/** Alcoholic products are shown but only available on quote (Belgian rules not validated). */
export function isOrderable(product: Product): boolean {
  return !product.alcoholic;
}

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((product) => product.id === id);
}

export function getVariant(product: Product, variantId?: string): Variant | undefined {
  if (!product.variants?.length) return undefined;
  return product.variants.find((v) => v.id === variantId);
}

/** Unit price in cents for a product (and variant, when the product has variants). */
export function unitPriceCents(product: Product, variantId?: string): number | undefined {
  if (product.variants?.length) return getVariant(product, variantId)?.priceCents;
  return variantId ? undefined : product.priceCents;
}

export function productsByCategory(category: Category | "all"): Product[] {
  return PRODUCTS.filter((product) => category === "all" || product.category === category);
}

export type SortKey = "featured" | "price-asc" | "price-desc" | "name";

export interface ProductFilter {
  category?: Category | "all";
  query?: string;
  tags?: Tag[];
  colors?: Color[];
  maxPriceCents?: number;
  sort?: SortKey;
  lang?: Lang;
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function filterProducts(filter: ProductFilter, products: readonly Product[] = PRODUCTS): Product[] {
  const lang = filter.lang ?? "fr";
  const q = normalize(filter.query?.trim() ?? "");
  const result = products.filter((p) => {
    if (filter.category && filter.category !== "all" && p.category !== filter.category) return false;
    if (q && !normalize(`${p.name[lang]} ${p.description[lang]} ${p.name.fr}`).includes(q)) return false;
    if (filter.tags?.length && !filter.tags.every((t) => p.tags.includes(t))) return false;
    if (filter.colors?.length && !filter.colors.some((c) => p.colors.includes(c))) return false;
    if (filter.maxPriceCents !== undefined && p.priceCents > filter.maxPriceCents) return false;
    return true;
  });
  const sort = filter.sort ?? "featured";
  return result.sort((a, b) => {
    if (sort === "price-asc") return a.priceCents - b.priceCents;
    if (sort === "price-desc") return b.priceCents - a.priceCents;
    if (sort === "name") return a.name[lang].localeCompare(b.name[lang], lang);
    return Number(b.featured) - Number(a.featured);
  });
}
