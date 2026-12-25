"use client";

import React, { useState } from "react";
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  KokoLogo,
  MastercardLogo,
  MintpayLogo,
  PayHereLogo,
  VisaLogo,
} from "@/components/payments/PaymentLogos";
import { ALL_CHECKOUT_PAYMENT_METHODS } from "@/lib/commerce";
import type { CheckoutPaymentMethod } from "@/server/types";

interface PaymentsTabProps {
  enabledPaymentMethods: CheckoutPaymentMethod[];
  onUpdatePaymentMethods: (
    nextMethods: CheckoutPaymentMethod[],
    changedLabel?: string,
    enabled?: boolean
  ) => Promise<boolean>;
}

interface PaymentOptionCardMeta {
  id: CheckoutPaymentMethod;
  title: string;
  desc: string;
  badge?: string;
  logo: React.ReactNode;
}

const PAYMENT_OPTIONS_META: PaymentOptionCardMeta[] = [
  {
    id: "payments_lk",
    title: "Card Payments (Visa / Mastercard)",
    desc: "3D Secure online debit and credit card checkout.",
    badge: "3D Secure",
    logo: (
      <span className="inline-flex items-center gap-1.5 shrink-0">
        <VisaLogo />
        <MastercardLogo />
      </span>
    ),
  },
  {
    id: "mintpay",
    title: "Mintpay (3 x 0% Installments)",
    desc: "Split purchase into 3 interest-free monthly installments via Mintpay.",
    badge: "BNPL",
    logo: <MintpayLogo size="md" variant="card" />,
  },
  {
    id: "koko",
    title: "Koko Pay (3 x 0% Installments)",
    desc: "Pay 1/3 today and the rest over 60 days interest-free via Koko.",
    badge: "BNPL",
    logo: <KokoLogo size="md" variant="card" />,
  },
  {
    id: "payhere",
    title: "PayHere Online Payment",
    desc: "Cards, LankaQR, Sampath Vishwa, Genie, FriMi, and eZ Cash.",
    logo: <PayHereLogo size="md" variant="card" />,
  },
  {
    id: "bank_transfer",
    title: "Direct Bank Transfer (Hatton National Bank)",
    desc: "CEFTS/SLIPS online transfer to HNB Kadawatha account with reference verification.",
    logo: (
      <span className="w-10 h-8 rounded-lg bg-oat border border-sand flex items-center justify-center text-sage-dark shrink-0">
        <Building2 className="w-4 h-4" />
      </span>
    ),
  },
  {
    id: "cod",
    title: "Cash on Delivery (COD)",
    desc: "Customer pays in Sri Lankan Rupees when the courier delivers the parcel.",
    logo: (
      <span className="w-10 h-8 rounded-lg bg-oat border border-sand flex items-center justify-center text-sage-dark shrink-0">
        <Banknote className="w-4 h-4" />
      </span>
    ),
  },
];

export function PaymentsTab({
  enabledPaymentMethods,
  onUpdatePaymentMethods,
}: PaymentsTabProps) {
  const [savingId, setSavingId] = useState<string | null>(null);

  const enabledSet = new Set<CheckoutPaymentMethod>(enabledPaymentMethods);
  const enabledCount = enabledSet.size;
  const totalCount = ALL_CHECKOUT_PAYMENT_METHODS.length;

  async function handleToggle(opt: PaymentOptionCardMeta) {
    const currentlyEnabled = enabledSet.has(opt.id);
    if (currentlyEnabled && enabledCount <= 1) {
      return;
    }

    const nextSet = new Set(enabledSet);
    if (currentlyEnabled) {
      nextSet.delete(opt.id);
    } else {
      nextSet.add(opt.id);
    }

    const nextList = ALL_CHECKOUT_PAYMENT_METHODS.filter((m) => nextSet.has(m));
    setSavingId(opt.id);
    try {
      await onUpdatePaymentMethods(nextList, opt.title, !currentlyEnabled);
    } finally {
      setSavingId(null);
    }
  }

  async function handleEnableAll() {
    setSavingId("all");
    try {
      await onUpdatePaymentMethods([...ALL_CHECKOUT_PAYMENT_METHODS]);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl bg-white border border-sand p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-sage-dark" />
            <h2 className="font-serif text-xl font-semibold text-ink">
              Checkout Payment Methods
            </h2>
          </div>
          <p className="text-xs text-muted">
            Control which payment options are visible to customers at checkout.
            Disabled methods are immediately hidden from checkout and blocked on
            new orders.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <span className="px-3.5 py-1.5 rounded-full bg-oat border border-sand text-xs font-semibold text-ink">
            {enabledCount} of {totalCount} active
          </span>
          {enabledCount < totalCount && (
            <button
              type="button"
              disabled={savingId !== null}
              onClick={() => void handleEnableAll()}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink text-cream px-4 py-1.5 text-xs font-semibold hover:bg-sage-dark transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Enable All
            </button>
          )}
        </div>
      </div>

      {/* Payment Method Toggle Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PAYMENT_OPTIONS_META.map((opt, idx) => {
          const isEnabled = enabledSet.has(opt.id);
          const isLastActive = isEnabled && enabledCount <= 1;
          const isBusy = savingId === opt.id || savingId === "all";

          return (
            <div
              key={opt.id}
              className={`rounded-3xl bg-white border p-5 shadow-sm transition flex flex-col justify-between gap-4 ${
                isEnabled
                  ? "border-sand"
                  : "border-sand/70 bg-oat/35 opacity-80"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  {opt.logo}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono text-muted">
                        #{idx + 1}
                      </span>
                      <h3 className="text-sm font-bold text-ink">
                        {opt.title}
                      </h3>
                      {opt.badge && (
                        <span className="px-2 py-0.5 rounded-md bg-oat text-ink text-[10px] font-semibold border border-sand">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-1 leading-relaxed">
                      {opt.desc}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-sand/70 flex items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                    isEnabled
                      ? "bg-sage-light text-sage-dark border border-emerald-200"
                      : "bg-oat text-muted border border-sand"
                  }`}
                >
                  {isEnabled ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Visible to Customers
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hidden at Checkout
                    </>
                  )}
                </span>

                <div className="flex items-center gap-2">
                  {isLastActive && (
                    <span className="text-[11px] text-muted">
                      Min 1 required
                    </span>
                  )}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    aria-label={`${isEnabled ? "Hide" : "Enable"} ${opt.title}`}
                    disabled={isBusy || isLastActive}
                    onClick={() => void handleToggle(opt)}
                    title={
                      isLastActive
                        ? "At least one payment method must remain enabled"
                        : isEnabled
                          ? `Hide ${opt.title} from customers`
                          : `Show ${opt.title} to customers`
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none disabled:opacity-45 disabled:cursor-not-allowed ${
                      isEnabled ? "bg-sage" : "bg-stone/50"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        isEnabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
