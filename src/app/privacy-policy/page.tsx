import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — adaredi.com",
  description:
    "How adaredi.com collects, protects, and uses your personal information across Sri Lanka orders, payments, and customer support.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-white">
      <section className="bg-zinc-50 border-b border-zinc-200/80 py-14 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] font-bold text-emerald-800">
            <ShieldCheck className="w-4 h-4" />
            Legal &amp; Data Protection
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-zinc-950 tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-zinc-500">
            Last updated: December 22, 2026 • Applicable to{" "}
            <strong className="text-zinc-800">adaredi.com</strong>
          </p>
        </div>
      </section>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8 text-sm sm:text-[15px] text-zinc-700 leading-relaxed">
        <p>
          At <strong>adaredi.com</strong> (&ldquo;Adaredi&rdquo;, &ldquo;we&rdquo;,
          &ldquo;our&rdquo;), based in <strong>Kadawatha, Sri Lanka</strong>, we
          value your privacy and are committed to safeguarding your personal
          information in accordance with Sri Lanka&apos;s Personal Data Protection
          Act (PDPA) and industry best practices.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            1. Information We Collect
          </h2>
          <p>When you browse, create an account, or place an order, we may collect:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Contact &amp; Delivery Details:</strong> Full name, email
              address, mobile/WhatsApp number, street address, city, district,
              and postal code.
            </li>
            <li>
              <strong>Order &amp; Transaction Records:</strong> Products ordered,
              bed sizes, quantities, delivery charges, selected payment method,
              and payment reference IDs (never raw card numbers or CVV codes).
            </li>
            <li>
              <strong>Account &amp; Communication Data:</strong> Hashed login
              credentials, saved wishlist items, product reviews, and contact
              inquiries.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            2. How We Use Your Information
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To process, pack, and deliver your orders across Sri Lanka.</li>
            <li>
              To send transactional order confirmations, payment verification
              updates, and dispatch notifications via email.
            </li>
            <li>
              To verify online payments and prevent fraud across our supported
              payment gateways.
            </li>
            <li>
              To respond to size questions, exchanges, villa/bulk orders, and
              customer support inquiries.
            </li>
            <li>
              To send product updates or seasonal offers only if you subscribe to
              our newsletter (you may unsubscribe at any time).
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            3. Payment Security &amp; Third-Party Services
          </h2>
          <p>
            Online payments on <strong>adaredi.com</strong> are processed through
            trusted Sri Lankan payment providers including{" "}
            <strong>PayHere</strong>, <strong>Payments.lk (PAYable)</strong>,{" "}
            <strong>Mintpay</strong>, and{" "}
            <strong>Koko Pay</strong>. We do <strong>not</strong> store your
            credit/debit card numbers, banking passwords, or CVV codes on our
            servers. All payment credentials and API secrets are protected
            server-side using encrypted HTTPS/TLS connections.
          </p>
          <p>
            We share only the minimum necessary details with our courier
            partners (name, address, phone number) to complete islandwide
            delivery, and with our email delivery service to send your order
            receipts.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            4. Cookies &amp; Local Storage
          </h2>
          <p>
            We use essential session cookies to keep you signed in securely and
            browser local storage to preserve your shopping bag and wishlist
            between visits. We do not sell or rent your personal data to third
            parties.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-zinc-950">
            5. Data Retention &amp; Your Rights
          </h2>
          <p>
            We retain order records as required for fulfillment, customer
            service, warranty/exchange handling, and Sri Lankan accounting
            obligations. You may request access to, correction of, or deletion of
            your personal account information by contacting us below.
          </p>
        </section>

        <section className="rounded-3xl bg-zinc-50 border border-zinc-200 p-6 sm:p-7 space-y-2">
          <h2 className="text-lg font-bold text-zinc-950">
            6. Contact Us About Privacy
          </h2>
          <p className="text-sm text-zinc-600">
            <strong>adaredi.com</strong> — Kadawatha, Sri Lanka
            <br />
            Email:{" "}
            <a
              href="mailto:hello@adaredi.com"
              className="text-emerald-800 font-semibold underline"
            >
              hello@adaredi.com
            </a>{" "}
            • Hotline / WhatsApp: <strong>078 95 45 620</strong>
          </p>
          <p className="text-xs text-zinc-500 pt-1">
            See also our{" "}
            <Link
              href="/terms-and-conditions"
              className="text-zinc-900 font-semibold underline"
            >
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link
              href="/contact"
              className="text-zinc-900 font-semibold underline"
            >
              Contact Us
            </Link>{" "}
            page.
          </p>
        </section>
      </article>
    </div>
  );
}
