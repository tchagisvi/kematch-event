import { PageTitle } from "@/components/page-title";
import { QuoteWizard } from "@/components/quote-wizard";

export const metadata = { title: "Demande de devis — KEMATCH EVENT" };

export default function Devis() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12">
      <PageTitle title="quote.title" intro="quote.intro" center />
      <QuoteWizard />
    </section>
  );
}
