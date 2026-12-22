"use client";

import React, { useState } from "react";
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not send message.", "error");
        return;
      }
      setSentMessage(
        data.message ||
          "Thank you! Our Kadawatha support team will reply within 24 hours."
      );
      showToast("Inquiry received by Adaredi!");
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    } catch {
      showToast("Network error submitting inquiry.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="max-w-2xl mb-10">
        <span className="text-xs uppercase tracking-[0.22em] font-semibold text-sage-dark">
          We&apos;re Here to Help
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-ink mt-1">
          Contact Adaredi
        </h1>
        <p className="text-sm sm:text-base text-muted mt-2">
          Questions about mattress sizing, delivery to your town, gift orders,
          or boutique hotel &amp; villa bulk pricing? Send us a note below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Your Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dilini Fernando"
                className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.lk"
                className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Phone / WhatsApp Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="077 123 4567"
                className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Subject *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Mattress Size / Order Question"
                className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Comment or Question *
            </label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us your mattress dimensions or order number..."
              className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
            />
          </div>

          {sentMessage && (
            <div className="p-3.5 rounded-2xl bg-sage-light text-sage-dark text-xs font-medium">
              ✓ {sentMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-ink text-cream px-8 py-3.5 text-sm font-semibold hover:bg-sage-dark transition inline-flex items-center gap-2 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? "Sending..." : "Send Inquiry"}
          </button>
        </form>

        {/* Info Sidebar */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-oat border border-sand p-7 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Kadawatha Studio &amp; Support
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-sage-dark shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-ink">Dispatch Hub</p>
                  <p className="text-muted">
                    Kadawatha, Sri Lanka
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-sage-dark shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-ink">Hotline &amp; WhatsApp</p>
                  <p className="text-muted">078 95 45 620 (+94 78 954 5620)</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-sage-dark shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-ink">Email</p>
                  <p className="text-muted">hello@adaredi.com</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-sage-dark shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-ink">Support Hours</p>
                  <p className="text-muted">
                    Monday – Saturday: 9:00 AM – 6:30 PM (SLST)
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-sand p-7 space-y-2">
            <h3 className="font-serif text-xl font-semibold text-ink">
              Villa &amp; Boutique Hospitality Orders
            </h3>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              Outfitting a guest house, Airbnb, or boutique hotel in Sri Lanka?
              We offer volume discounts on 10+ sets of our 400TC Satin Stripe
              and Pure Twill essentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
