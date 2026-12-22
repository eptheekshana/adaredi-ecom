import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchModal } from "@/components/search/SearchModal";
import { ChristmasAmbiance } from "@/components/christmas/ChristmasAmbiance";

export const metadata: Metadata = {
  title: {
    default: "Adaredi — Luxury Cotton Bedsheets & Home Textiles | adaredi.com",
    template: "%s | Adaredi.com",
  },
  description:
    "Shop breathable combed cotton, signature twill weave, botanical & kids bedsheet sets crafted for restful tropical nights. Islandwide delivery & Cash on Delivery across Sri Lanka.",
  keywords: [
    "adaredi",
    "adaredi.com",
    "bedsheets Sri Lanka",
    "cotton bedsheets Colombo",
    "twill cotton bedding",
    "fitted bedsheets Sri Lanka",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-cream text-ink">
        <StoreProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <SearchModal />
          <ChristmasAmbiance />
        </StoreProvider>
      </body>
    </html>
  );
}
