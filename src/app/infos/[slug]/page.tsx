import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INFO_PAGES } from "@/lib/legal";

export function generateStaticParams() {
  return Object.keys(INFO_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/infos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${INFO_PAGES[slug]?.title ?? "Informations"} — KEMATCH EVENT` };
}

export default async function InfoPage({ params }: PageProps<"/infos/[slug]">) {
  const { slug } = await params;
  const page = INFO_PAGES[slug];
  if (!page) notFound();
  return (
    <article lang="fr" className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-5xl text-terracotta">{page.title}</h1>
      <p className="mt-3 rounded-xl bg-peach/30 p-3 text-xs">
        Modèle à compléter et à faire valider juridiquement par KEMATCH EVENT avant usage commercial.
      </p>
      {page.sections.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="font-serif text-2xl text-brown">{s.heading}</h2>
          <p className="mt-2 leading-relaxed text-brown/80">{s.body}</p>
        </section>
      ))}
    </article>
  );
}
