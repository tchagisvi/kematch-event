"use client";

import Image from "next/image";
import type { Category, Product } from "@/lib/catalogue";
import { useLang } from "./lang-provider";

const GRADIENTS: Record<Category, string> = {
  sweet: "from-peach via-ivory to-coral/30",
  savory: "from-copper/40 via-ivory to-peach/60",
  mocktail: "from-coral/40 via-peach/40 to-ivory",
  signature: "from-terracotta/50 via-coral/30 to-copper/40",
  drink: "from-peach/70 via-ivory to-copper/30",
  cocktail: "from-brown/40 via-copper/30 to-peach/40",
};

/** Product visual: the uploaded photo if any, otherwise an illustrated card. Always labelled as an illustration. */
export function ProductVisual({ product, size = "md" }: { product: Product; size?: "md" | "lg" }) {
  const { lang, t } = useLang();
  const height = size === "lg" ? "h-80" : "h-44";
  return (
    <div className={`relative ${height} overflow-hidden bg-gradient-to-br ${GRADIENTS[product.category]}`}>
      {product.image ? (
        <Image src={product.image} alt={product.name[lang]} fill className="object-cover" sizes="(max-width: 768px) 100vw, 33vw" />
      ) : (
        <div className="flex h-full items-center justify-center" aria-hidden="true">
          <span className={`${size === "lg" ? "text-9xl" : "text-7xl"} drop-shadow-md transition duration-300 group-hover:scale-110`}>
            {product.emoji}
          </span>
        </div>
      )}
      <span className="absolute bottom-2 right-2 rounded bg-white/80 px-2 py-0.5 text-[10px] uppercase tracking-wide text-brown/60">
        {t("product.illustration")}
      </span>
    </div>
  );
}
