import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Feather, HeartHandshake, Leaf, Sun } from "lucide-react";

export const metadata: Metadata = {
  title: "Our Story | Woven for Tropical Rest",
  description:
    "Learn how Adaredi crafts breathable pure cotton and twill bedsheet sets tailored for Sri Lankan homes.",
};

export default function AboutPage() {
  return (
    <div>
      <section className="bg-oat border-b border-sand py-14 lg:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <span className="text-xs uppercase tracking-[0.24em] font-semibold text-sage-dark">
            About Adaredi • ඇඳ රෙදි
          </span>
          <h1 className="font-serif text-4xl sm:text-6xl font-semibold text-ink leading-tight">
            Honest natural cotton, thoughtfully tailored for Sri Lankan nights.
          </h1>
          <p className="text-base sm:text-lg text-muted leading-relaxed max-w-2xl mx-auto">
            Named after the Sinhala words for bedsheets (<em>&ldquo;Ada Redi&rdquo;</em>),
            Adaredi began in Kadawatha, Sri Lanka with one clear mission: bring genuinely
            breathable, non-synthetic, aesthetically calming bedding within
            reach of every home on the island.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 md:grid-cols-2 gap-8">
        {[
          {
            icon: Sun,
            title: "Engineered for Tropical Humidity",
            desc: "Many imported microfibers trap body heat in Sri Lanka's warm climate. Our 260–400 thread count combed and twill cotton weaves let air circulate freely all night.",
          },
          {
            icon: Leaf,
            title: "Skin-Safe Eco-Reactive Dyes",
            desc: "From our Ginkgo Leaf stripes to our Playful Bear kids sets, every motif is printed with gentle reactive dyes free from harsh chemical stiffness.",
          },
          {
            icon: Feather,
            title: "Generous Local Mattress Sizing",
            desc: "We measure our Single, Double, Queen, and King sheets for real Sri Lankan mattresses, giving you deep corners that stay tucked in.",
          },
          {
            icon: HeartHandshake,
            title: "Direct-to-Home Sri Lankan Value",
            desc: "By designing in-house and delivering directly via adaredi.com without department-store markups, luxury cotton stays refreshingly affordable.",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-3xl bg-white border border-sand p-8 shadow-card space-y-3"
          >
            <div className="w-12 h-12 rounded-2xl bg-sage-light text-sage-dark flex items-center justify-center">
              <card.icon className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {card.title}
            </h2>
            <p className="text-sm text-muted leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </section>

      <section className="max-w-4xl mx-auto px-4 pb-20 text-center">
        <div className="rounded-3xl bg-ink text-cream p-10 sm:p-12 space-y-4">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold">
            Ready to transform your sleep?
          </h2>
          <p className="text-stone text-sm max-w-lg mx-auto">
            Explore 12 curated designs with islandwide Cash on Delivery and our
            7-day easy size-exchange promise.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-gold text-ink px-7 py-3.5 text-sm font-semibold hover:bg-cream transition"
          >
            Explore the Collection
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
