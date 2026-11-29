import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PRODUCTS, getProduct } from "@/lib/catalogue";
import { ProductDetail } from "@/components/product-detail";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/produits/[id]">): Promise<Metadata> {
  const { id } = await params;
  const product = getProduct(id);
  return product
    ? { title: `${product.name.fr} — KEMATCH EVENT`, description: product.description.fr }
    : { title: "KEMATCH EVENT" };
}

export default async function ProductPage({ params }: PageProps<"/produits/[id]">) {
  const { id } = await params;
  if (!getProduct(id)) notFound();
  return <ProductDetail id={id} />;
}
