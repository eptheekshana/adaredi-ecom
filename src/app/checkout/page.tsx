"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Building2,
  CalendarClock,
  CreditCard,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  KokoLogo,
  MastercardLogo,
  MintpayLogo,
  VisaLogo,
} from "@/components/payments/PaymentLogos";
import {
  ALL_CHECKOUT_PAYMENT_METHODS,
  calculateShippingFee,
  formatLKR,
  formatVariantLabel,
  getCartLineKey,
  getRegularUnitPrice,
  getThreeInstallments,
  isBnplPayment,
  normalizeEnabledPaymentMethods,
  normalizePaymentMethodOrder,
  SRI_LANKA_DISTRICTS,
} from "@/lib/commerce";
import type { CheckoutPaymentMethod, Order, PaymentMethod } from "@/server/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, user, clearCart, showToast } = useStore();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("Colombo");
  const [postalCode, setPostalCode] = useState("");
  const [notes, setNotes] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("payments_lk");
  const [enabledPaymentMethods, setEnabledPaymentMethods] = useState<
    CheckoutPaymentMethod[]
  >(() => [...ALL_CHECKOUT_PAYMENT_METHODS]);
  const [paymentReference, setPaymentReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPaymentSettings() {
      try {
        const res = await fetch("/api/settings/payments", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          enabledPaymentMethods?: CheckoutPaymentMethod[];
          paymentMethodOrder?: CheckoutPaymentMethod[];
        };
        if (!active) return;
        const order = normalizePaymentMethodOrder(json.paymentMethodOrder);
        const normalized = normalizeEnabledPaymentMethods(
          json.enabledPaymentMethods,
          order
        );
        setEnabledPaymentMethods(normalized);
        // Default to the admin's #1 ordered enabled payment method
        setPaymentMethod(normalized[0]);
      } catch {
        // Keep defaults if network request fails transiently
      }
    }
    void loadPaymentSettings();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  const bnplSelected = isBnplPayment(paymentMethod);
  const regularSubtotal = items.reduce(
    (sum, item) => sum + getRegularUnitPrice(item) * item.quantity,
    0
  );
  const discountExcluded = Math.max(0, regularSubtotal - subtotal);
  const effectiveSubtotal = bnplSelected ? regularSubtotal : subtotal;
  const shipping = calculateShippingFee(district, false);
  const total = effectiveSubtotal + shipping.fee;
  const regularShipping = calculateShippingFee(district, false);
  const bnplTotal = regularSubtotal + regularShipping.fee;
  const installments = getThreeInstallments(bnplTotal);

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
            ...(i.designProductId ? { designProductId: i.designProductId } : {}),
          })),
          shippingAddress: {
            fullName,
            email,
            phone,
            addressLine1,
            addressLine2: addressLine2 || undefined,
            city,
            district,
            postalCode: postalCode || undefined,
            notes: notes.trim() || undefined,
          },
          paymentMethod,
          paymentReference: paymentReference || undefined,
        }),
      });

      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        showToast(data.error || "Could not complete order.", "error");
        return;
      }

      if (paymentMethod === "payhere") {
        const phRes = await fetch("/api/payhere/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber: data.order.orderNumber,
            email: data.order.shippingAddress.email,
          }),
        });
        const phData = (await phRes.json()) as {
          mode?: "hosted" | "pending_merchant_credentials";
          actionUrl?: string;
          fields?: Record<string, string>;
          message?: string;
        };

        clearCart();

        if (phRes.ok && phData.mode === "hosted" && phData.actionUrl && phData.fields) {
          showToast(`Redirecting to PayHere for ${data.order.orderNumber}...`);
          const form = document.createElement("form");
          form.method = "POST";
          form.action = phData.actionUrl;
          Object.entries(phData.fields).forEach(([key, value]) => {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = key;
            input.value = value;
            form.appendChild(input);
          });
          document.body.appendChild(form);
          form.submit();
          return;
        }

        showToast(
          `Order ${data.order.orderNumber} created (PayHere ready, awaiting Merchant ID in .env.local).`
        );
        router.push(
          `/order-confirmation/${data.order.orderNumber}?email=${encodeURIComponent(
            data.order.shippingAddress.email
          )}&payhere=pending`
        );
        return;
      }

      if (paymentMethod === "payments_lk") {
        const plkRes = await fetch("/api/payments-lk/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber: data.order.orderNumber,
            email: data.order.shippingAddress.email,
          }),
        });
        const plkData = (await plkRes.json()) as {
          mode?: "hosted" | "pending_credentials";
          checkoutUrl?: string;
          error?: string;
        };

        clearCart();

        if (plkRes.ok && plkData.mode === "hosted" && plkData.checkoutUrl) {
          showToast(
            `Redirecting to secure card checkout for ${data.order.orderNumber}...`
          );
          window.location.href = plkData.checkoutUrl;
          return;
        }

        showToast(
          `Order ${data.order.orderNumber} created (Card payment pending gateway setup).`
        );
        router.push(
          `/order-confirmation/${data.order.orderNumber}?email=${encodeURIComponent(
            data.order.shippingAddress.email
          )}&payments_lk=pending`
        );
        return;
      }

      if (paymentMethod === "mintpay") {
        const mpRes = await fetch("/api/mintpay/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber: data.order.orderNumber,
            email: data.order.shippingAddress.email,
          }),
        });
        const mpData = (await mpRes.json().catch(() => ({}))) as {
          mode?: "hosted" | "pending_credentials";
          purchaseId?: string;
          checkoutUrl?: string;
          message?: string;
          error?: string;
        };

        if (mpRes.ok && mpData.mode === "hosted" && mpData.checkoutUrl) {
          clearCart();
          showToast(`Redirecting to Mintpay for ${data.order.orderNumber}...`);
          window.location.href = mpData.checkoutUrl;
          return;
        }

        // Keep cart intact if Mintpay could not open so the shopper can retry or choose another method
        showToast(
          mpData.error ||
            mpData.message ||
            "Unable to redirect to Mintpay checkout right now. Please try again or select another payment method.",
          "error"
        );
        return;
      }

      clearCart();
      showToast(`Order ${data.order.orderNumber} placed!`);
      router.push(
        `/order-confirmation/${data.order.orderNumber}?email=${encodeURIComponent(
          data.order.shippingAddress.email
        )}`
      );
    } catch {
      showToast("Network error placing order.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="bg-oat border-b border-sand py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs uppercase tracking-[0.2em] font-semibold text-sage-dark">
            Secure Sri Lanka Checkout
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mt-1">
            Complete Your Adaredi Order
          </h1>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
          <h2 className="font-serif text-3xl font-semibold text-ink">
            Your bag is empty
          </h2>
          <p className="text-sm text-muted">
            Add a bedsheet set before proceeding to checkout.
          </p>
          <Link
            href="/shop"
            className="inline-block rounded-full bg-ink text-cream px-7 py-3.5 text-sm font-semibold"
          >
            Shop Bedding
          </Link>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
          <form
            onSubmit={handlePlaceOrder}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10"
          >
            {/* Left Form */}
            <div className="lg:col-span-7 space-y-8">
              {/* Contact & Delivery */}
              <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  1. Delivery Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nethmi Perera"
                      className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Email Address (for Order Tracking) *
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

                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Mobile Number (Courier Call/SMS) *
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

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Street Address / House No. *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="42/B Havelock Gardens"
                      className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Apartment, Lane, or Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      placeholder="Near Havelock City Mall"
                      className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      City / Town *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Colombo 05"
                      className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      District *
                    </label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full rounded-xl border border-sand bg-white px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
                    >
                      {SRI_LANKA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Postal Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="00500"
                      className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Delivery Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Call before arrival"
                      className="w-full rounded-xl border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-sage"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  2. Payment Method
                </h2>

                <div className="space-y-3">
                  {(() => {
                    const optionsById = {
                      payments_lk: {
                        id: "payments_lk" as const,
                        icon: CreditCard,
                        brandLogo: (
                          <span className="inline-flex items-center gap-1.5 shrink-0">
                            <VisaLogo />
                            <MastercardLogo />
                          </span>
                        ),
                        badge: "bg-emerald-700 text-white" as string | null,
                        badgeText: "3D Secure" as string | undefined,
                        title: "Card Payments (Visa / Mastercard)",
                        desc: "Pay securely online with any Visa or Mastercard debit or credit card via 3D Secure checkout.",
                      },
                      mintpay: {
                        id: "mintpay" as const,
                        icon: CalendarClock,
                        brandLogo: <MintpayLogo size="md" variant="card" />,
                        badge: "bg-[#031E36] text-white" as string | null,
                        badgeText: "0% Interest" as string | undefined,
                        title: `Mintpay: 3 × ${formatLKR(installments[0])}`,
                        desc: "Split into 3 interest-free monthly installments using any Visa or Mastercard.",
                      },
                      koko: {
                        id: "koko" as const,
                        icon: CalendarClock,
                        brandLogo: <KokoLogo size="md" variant="card" />,
                        badge: "bg-indigo-950 text-white" as string | null,
                        badgeText: "0% Interest" as string | undefined,
                        title: `Koko Pay: 3 × ${formatLKR(installments[0])}`,
                        desc: "Pay 1/3 today and the rest over 60 days with zero interest via Koko.",
                      },
                      payhere: {
                        id: "payhere" as const,
                        icon: CreditCard,
                        brandLogo: (
                          <span className="inline-flex items-center gap-1.5 shrink-0">
                            <VisaLogo />
                            <MastercardLogo />
                          </span>
                        ),
                        badge: null as string | null,
                        badgeText: undefined as string | undefined,
                        title:
                          "PayHere Online Payment (Cards, LankaQR, FriMi, Genie)",
                        desc: "Pay securely in LKR via Visa, Mastercard, Amex, Sampath Vishwa, Genie, FriMi, or eZ Cash.",
                      },
                      bank_transfer: {
                        id: "bank_transfer" as const,
                        icon: Building2,
                        brandLogo: null,
                        badge: null as string | null,
                        badgeText: undefined as string | undefined,
                        title: "Direct Bank Transfer (Hatton National Bank)",
                        desc: "Transfer online via CEFTS/SLIPS to our HNB Kadawatha account and enter your reference number.",
                      },
                      cod: {
                        id: "cod" as const,
                        icon: Banknote,
                        brandLogo: null,
                        badge: null as string | null,
                        badgeText: undefined as string | undefined,
                        title: "Cash on Delivery (COD)",
                        desc: "Pay in Sri Lankan Rupees when our courier hands over your parcel.",
                      },
                    };
                    return enabledPaymentMethods
                      .map((methodId) => optionsById[methodId])
                      .filter(Boolean)
                      .map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-3.5 p-4 rounded-2xl border cursor-pointer transition ${
                        paymentMethod === opt.id
                          ? "border-sage bg-sage-light/45"
                          : "border-sand hover:border-ink/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === opt.id}
                        onChange={() => setPaymentMethod(opt.id)}
                        className="mt-1 accent-sage"
                      />
                      {opt.brandLogo ? (
                        opt.brandLogo
                      ) : (
                        <opt.icon className="w-5 h-5 text-sage-dark shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink">
                            {opt.title}
                          </p>
                          {opt.badge && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${opt.badge}`}
                            >
                              {opt.badgeText}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted mt-0.5">{opt.desc}</p>
                      </div>
                    </label>
                    ));
                  })()}
                </div>

                {paymentMethod === "payments_lk" && (
                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="font-bold text-zinc-950">
                        Secure Card Payment (3D Secure)
                      </p>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[10px]">
                        Visa &amp; Mastercard • PCI Safe
                      </span>
                    </div>
                    <p className="text-zinc-600 leading-relaxed">
                      You will be redirected to our encrypted 3D Secure card
                      checkout page to complete your payment in LKR. Card
                      details are never stored on our servers.
                    </p>
                  </div>
                )}

                {paymentMethod === "payhere" && (
                  <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 text-xs space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="font-bold text-zinc-950">
                        PayHere Sri Lanka Secure Checkout
                      </p>
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold text-[10px]">
                        256-Bit SSL • Server-Signed
                      </span>
                    </div>
                    <p className="text-zinc-600 leading-relaxed">
                      You will be redirected to PayHere&apos;s encrypted gateway
                      to complete your LKR payment. API keys stay protected on
                      the server and are never exposed in your browser.
                    </p>
                    <div className="rounded-xl bg-white border border-blue-100 p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/payments/payhere-banner.png"
                        alt="PayHere supported Sri Lankan payment methods"
                        className="w-full max-w-md h-auto object-contain"
                      />
                    </div>
                  </div>
                )}

                {(paymentMethod === "mintpay" || paymentMethod === "koko") && (
                  <div
                    className={`p-4 rounded-2xl border space-y-3 text-xs ${
                      paymentMethod === "mintpay"
                        ? "bg-sky-50/60 border-sky-200"
                        : "bg-pink-50/50 border-pink-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="font-bold text-zinc-950">
                        {paymentMethod === "mintpay" ? "Mintpay" : "Koko Pay"} 3 ×
                        0% Interest Schedule
                      </p>
                      {paymentMethod === "mintpay" ? (
                        <MintpayLogo size="sm" />
                      ) : (
                        <KokoLogo size="sm" />
                      )}
                    </div>
                    {discountExcluded > 0 && (
                      <p className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        Discounts do not apply for Mintpay &amp; Koko Pay. Regular
                        price (+{formatLKR(discountExcluded)}) is used for your
                        installment total.
                      </p>
                    )}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-white border border-zinc-200">
                        <span className="text-[10px] text-zinc-500 block">
                          1st (Today)
                        </span>
                        <strong className="text-sm font-extrabold text-zinc-950">
                          {formatLKR(installments[0])}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-zinc-200">
                        <span className="text-[10px] text-zinc-500 block">
                          2nd (30 Days)
                        </span>
                        <strong className="text-sm font-extrabold text-zinc-950">
                          {formatLKR(installments[1])}
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-zinc-200">
                        <span className="text-[10px] text-zinc-500 block">
                          3rd (60 Days)
                        </span>
                        <strong className="text-sm font-extrabold text-zinc-950">
                          {formatLKR(installments[2])}
                        </strong>
                      </div>
                    </div>
                    <input
                      type="tel"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder={`Optional: Registered ${
                        paymentMethod === "mintpay" ? "Mintpay" : "Koko"
                      } Mobile Number`}
                      className="w-full rounded-xl bg-white border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900"
                    />
                  </div>
                )}

                {paymentMethod === "bank_transfer" && (
                  <div className="p-4 rounded-2xl bg-oat border border-sand text-xs space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-ink">
                      <p>
                        <span className="text-muted">Bank:</span>{" "}
                        <strong>Hatton National Bank</strong>
                      </p>
                      <p>
                        <span className="text-muted">Account Name:</span>{" "}
                        <strong>ADAREDI.COM</strong>
                      </p>
                      <p>
                        <span className="text-muted">Account Number:</span>{" "}
                        <strong className="font-mono text-sm">084010026847</strong>
                      </p>
                      <p>
                        <span className="text-muted">Branch:</span>{" "}
                        <strong>Kadawatha Branch</strong>
                      </p>
                    </div>
                    <input
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="Optional: Transfer Reference / Slip ID"
                      className="w-full rounded-xl bg-white border border-sand px-3.5 py-2 text-sm text-ink"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Right Summary */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white border border-sand p-6 sm:p-8 shadow-card space-y-5 sticky top-28">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Order Summary
                </h2>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={getCartLineKey(item)}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt={item.productName}
                          className="w-12 h-12 rounded-xl object-cover bg-oat border border-sand shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink truncate">
                            {item.productName}
                          </p>
                          <p className="text-xs text-muted">
                            {formatVariantLabel(item.size, item.sheetStyle)} ×{" "}
                            {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-ink shrink-0">
                        {formatLKR(
                          (bnplSelected
                            ? getRegularUnitPrice(item)
                            : item.unitPrice) * item.quantity
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                {bnplSelected ? (
                  <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/90 text-xs text-amber-950 flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Regular Price Applied:</strong> Discounts (including
                      the Rs. 100 Twill Cotton discount) do not apply for Mintpay
                      &amp; Koko Pay orders.
                    </span>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 text-xs text-emerald-950 flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Rs. 100 Special Discount</strong> is automatically
                      included on all Twill Cotton sets (excluded for Mintpay
                      &amp; Koko).
                    </span>
                  </div>
                )}

                <div className="space-y-2 pt-3 border-t border-sand text-sm">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span className="text-ink font-medium">
                      {formatLKR(effectiveSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>
                      Delivery ({district} • {shipping.eta})
                    </span>
                    <span className="text-ink font-medium">
                      {shipping.isFree ? "FREE" : formatLKR(shipping.fee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-ink pt-3 border-t border-sand">
                    <span>Total Payable</span>
                    <span>{formatLKR(total)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-ink text-cream py-4 text-sm font-semibold hover:bg-sage-dark transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  {submitting
                    ? "Confirming Your Order..."
                    : `Place Order (${formatLKR(total)})`}
                </button>

                <p className="text-xs text-muted text-center flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-sage-dark" />
                  7-day size exchange guarantee across Sri Lanka
                </p>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
