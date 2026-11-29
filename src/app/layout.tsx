import type { Metadata } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartProvider } from "@/components/cart-provider";
import { LangProvider } from "@/components/lang-provider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { WhatsAppButton } from "@/components/whatsapp-button";
import "./globals.css";

const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"] });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KEMATCH EVENT — Moments mémorables ensemble",
  description:
    "Mignardises, bouchées salées, mocktails et boissons artisanales pour vos événements en Belgique. Demandez votre devis en ligne.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script may add the "dark" class before React hydrates.
    <html lang="fr" suppressHydrationWarning className={`${playfair.variable} ${montserrat.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <LangProvider>
          <CartProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <WhatsAppButton />
          </CartProvider>
        </LangProvider>
      </body>
    </html>
  );
}
