import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions | adaredi.com",
  description:
    "Terms and conditions for shopping at adaredi.com, including Sri Lanka delivery rates, official bedding sizes, payments, and 7-day easy exchanges.",
};

export default function TermsAndConditionsPage() {
  return (
    <div className="bg-white">
      <section className="bg-zinc-50 border-b border-zinc-200/80 py-14 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] font-bold text-emerald-800">
            <FileText className="w-4 h-4" />
            Policies &amp; Store Terms
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-zinc-950 tracking-tight">
            Terms &amp; Conditions
          </h1>
          <p className="text-sm text-zinc-500">
            Last updated: December 22, 2026 • Applicable to{" "}
            <strong className="text-zinc-800">adaredi.com</strong>
          </p>
        </div>
      </section>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8 text-sm sm:text-[15px] text-zinc-700 leading-relaxed">
        <p>
          Welcome to <strong>adaredi.com</strong>. By accessing our website or
          placing an order, you agree to the following Terms &amp; Conditions
          governing purchases made from our store in{" "}
          <strong>Kadawatha, Sri Lanka</strong>.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            1. Products, Sizing &amp; Set Contents
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Every bedsheet set (Single 6×3 ft, Double 6×4 ft, Queen 6×5 ft,
              King 6×6 ft, and Super King 6×7 ft) includes{" "}
              <strong>1 Bedsheet &amp; 2 Matching Pillow Cases</strong>.
            </li>
            <li>
              <strong>100% Fully Cotton Collection</strong> features 100&quot;
              sheet length; <strong>Twill Cotton Collection</strong> features
              90&quot; sheet length. Please review our{" "}
              <Link
                href="/size-guide"
                className="text-emerald-800 font-semibold underline"
              >
                Size &amp; Pricing Guide
              </Link>{" "}
              before ordering.
            </li>
            <li>
              Slight variations in screen color calibration may occur between
              studio product images and physical fabric under different lighting.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            2. Pricing &amp; Discounts
          </h2>
          <p>
            All prices are listed in <strong>Sri Lankan Rupees (LKR)</strong>.
            The automatic <strong>Rs. 100 discount</strong> applies to all sets
            in the Twill Cotton Collection for direct payments (COD, PayHere,
            Payments.lk, and Bank Transfer). <strong>Discounts do not apply</strong>{" "}
            to <strong>Mintpay</strong> and <strong>Koko Pay</strong> orders,
            which are charged at the regular undiscounted price. We reserve the
            right to update prices or stock availability without prior notice
            for future orders.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            3. Accepted Payment Methods
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Cash on Delivery (COD):</strong> Pay in LKR when your
              parcel arrives.
            </li>
            <li>
              <strong>PayHere Online Payment:</strong> Secure LKR card and local
              wallet checkout (Visa, Mastercard, Amex, Genie, FriMi, LankaQR).
            </li>
            <li>
              <strong>Payments.lk (PAYable):</strong> Hosted 3D Secure card
              checkout in LKR.
            </li>
            <li>
              <strong>Mintpay &amp; Koko Pay:</strong> Split eligible purchases
              into 3 interest-free installments per provider terms.
            </li>
            <li>
              <strong>Direct Bank Transfer:</strong> Hatton National Bank (HNB),
              Account Name: <strong>ADAREDI.COM</strong>, Account No:{" "}
              <strong>084010026847</strong>, Kadawatha Branch. Orders are
              dispatched once payment is verified.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            4. Delivery Rates &amp; Timeframes
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Colombo District:</strong> Rs. 420 (1–2 working days).
            </li>
            <li>
              <strong>Islandwide (All other districts except Colombo):</strong>{" "}
              Rs. 500 (1–2 working days Gampaha; 2–4 working days islandwide).
            </li>
            <li>
              <strong>Free Delivery:</strong> Automatically applied on orders of{" "}
              <strong>Rs. 5,000 or more</strong>.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            5. Exchanges, Returns &amp; Cancellations
          </h2>
          <p>
            We offer a <strong>7-day easy size or design exchange</strong>{" "}
            across Sri Lanka provided the bedding is unused, unwashed, and in
            its original packaging. For defective or incorrect items received, we
            will arrange a replacement at no additional cost. Please contact our
            support team within 48 hours of delivery with photos of the item.
          </p>
          <p>
            Orders may be cancelled prior to courier dispatch by calling or
            sending a WhatsApp message to <strong>078 95 45 620</strong>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            6. Governing Law
          </h2>
          <p>
            These Terms &amp; Conditions are governed by the laws of the
            Democratic Socialist Republic of Sri Lanka. Any disputes arising
            from purchases on adaredi.com shall be subject to the jurisdiction
            of the courts of Sri Lanka.
          </p>
        </section>

        <section className="rounded-3xl bg-zinc-50 border border-zinc-200 p-6 sm:p-7 space-y-2">
          <h2 className="text-lg font-bold text-zinc-950">
            7. Contact Information
          </h2>
          <p className="text-sm text-zinc-600">
            <strong>adaredi.com</strong>, Kadawatha, Sri Lanka
            <br />
            Email:{" "}
            <a
              href="mailto:info@adaredi.com"
              className="text-emerald-800 font-semibold underline"
            >
              info@adaredi.com
            </a>{" "}
            • Hotline / WhatsApp: <strong>078 95 45 620</strong>
          </p>
          <p className="text-xs text-zinc-500 pt-1">
            Review our{" "}
            <Link
              href="/privacy-policy"
              className="text-zinc-900 font-semibold underline"
            >
              Privacy Policy
            </Link>{" "}
            or reach out via{" "}
            <Link
              href="/contact"
              className="text-zinc-900 font-semibold underline"
            >
              Contact Us
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
