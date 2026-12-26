"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  GripVertical,
  RotateCcw,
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
  paymentMethodOrder: CheckoutPaymentMethod[];
  onUpdatePaymentSettings: (
    payload: {
      enabledPaymentMethods?: CheckoutPaymentMethod[];
      paymentMethodOrder?: CheckoutPaymentMethod[];
    },
    toastMessage?: string,
    toastType?: "success" | "info"
  ) => Promise<boolean>;
}

interface PaymentOptionCardMeta {
  id: CheckoutPaymentMethod;
  title: string;
  desc: string;
  badge?: string;
  logo: React.ReactNode;
}

const PAYMENT_OPTIONS_BY_ID: Record<
  CheckoutPaymentMethod,
  PaymentOptionCardMeta
> = {
  payments_lk: {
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
  mintpay: {
    id: "mintpay",
    title: "Mintpay (3 x 0% Installments)",
    desc: "Split purchase into 3 interest-free monthly installments via Mintpay.",
    badge: "BNPL",
    logo: <MintpayLogo size="md" variant="card" />,
  },
  koko: {
    id: "koko",
    title: "Koko Pay (3 x 0% Installments)",
    desc: "Pay 1/3 today and the rest over 60 days interest-free via Koko.",
    badge: "BNPL",
    logo: <KokoLogo size="md" variant="card" />,
  },
  payhere: {
    id: "payhere",
    title: "PayHere Online Payment",
    desc: "Cards, LankaQR, Sampath Vishwa, Genie, FriMi, and eZ Cash.",
    logo: <PayHereLogo size="md" variant="card" />,
  },
  bank_transfer: {
    id: "bank_transfer",
    title: "Direct Bank Transfer (Hatton National Bank)",
    desc: "CEFTS/SLIPS online transfer to HNB Kadawatha account with reference verification.",
    logo: (
      <span className="w-10 h-8 rounded-lg bg-oat border border-sand flex items-center justify-center text-sage-dark shrink-0">
        <Building2 className="w-4 h-4" />
      </span>
    ),
  },
  cod: {
    id: "cod",
    title: "Cash on Delivery (COD)",
    desc: "Customer pays in Sri Lankan Rupees when the courier delivers the parcel.",
    logo: (
      <span className="w-10 h-8 rounded-lg bg-oat border border-sand flex items-center justify-center text-sage-dark shrink-0">
        <Banknote className="w-4 h-4" />
      </span>
    ),
  },
};

export function PaymentsTab({
  enabledPaymentMethods,
  paymentMethodOrder,
  onUpdatePaymentSettings,
}: PaymentsTabProps) {
  const [savingId, setSavingId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<CheckoutPaymentMethod | null>(null);
  const [dragOverId, setDragOverId] = useState<CheckoutPaymentMethod | null>(
    null
  );

  const enabledSet = new Set<CheckoutPaymentMethod>(enabledPaymentMethods);
  const enabledCount = enabledSet.size;
  const totalCount = ALL_CHECKOUT_PAYMENT_METHODS.length;

  const isCustomOrder = paymentMethodOrder.some(
    (m, i) => m !== ALL_CHECKOUT_PAYMENT_METHODS[i]
  );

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

    const nextEnabled = paymentMethodOrder.filter((m) => nextSet.has(m));
    setSavingId(opt.id);
    try {
      await onUpdatePaymentSettings(
        {
          enabledPaymentMethods: nextEnabled,
          paymentMethodOrder,
        },
        !currentlyEnabled
          ? `Enabled ${opt.title} at checkout`
          : `Hidden ${opt.title} from customers`,
        !currentlyEnabled ? "success" : "info"
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= paymentMethodOrder.length) return;

    const nextOrder = [...paymentMethodOrder];
    [nextOrder[index], nextOrder[targetIndex]] = [
      nextOrder[targetIndex],
      nextOrder[index],
    ];
    const movedMeta = PAYMENT_OPTIONS_BY_ID[paymentMethodOrder[index]];
    const nextEnabled = nextOrder.filter((m) => enabledSet.has(m));

    setSavingId(movedMeta.id);
    try {
      await onUpdatePaymentSettings(
        {
          paymentMethodOrder: nextOrder,
          enabledPaymentMethods: nextEnabled,
        },
        `Moved ${movedMeta.title} to position #${targetIndex + 1}`
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleDropOn(targetId: CheckoutPaymentMethod) {
    const fromId = draggedId;
    setDraggedId(null);
    setDragOverId(null);

    if (!fromId || fromId === targetId) return;
    const fromIdx = paymentMethodOrder.indexOf(fromId);
    const toIdx = paymentMethodOrder.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextOrder = [...paymentMethodOrder];
    const [removed] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, removed);

    const movedMeta = PAYMENT_OPTIONS_BY_ID[fromId];
    const nextEnabled = nextOrder.filter((m) => enabledSet.has(m));

    setSavingId(fromId);
    try {
      await onUpdatePaymentSettings(
        {
          paymentMethodOrder: nextOrder,
          enabledPaymentMethods: nextEnabled,
        },
        `Moved ${movedMeta.title} to position #${toIdx + 1}`
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleEnableAll() {
    setSavingId("all");
    try {
      await onUpdatePaymentSettings(
        {
          paymentMethodOrder,
          enabledPaymentMethods: [...paymentMethodOrder],
        },
        "Enabled all checkout payment methods"
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleResetOrder() {
    setSavingId("order");
    try {
      const defaultOrder = [...ALL_CHECKOUT_PAYMENT_METHODS];
      const nextEnabled = defaultOrder.filter((m) => enabledSet.has(m));
      await onUpdatePaymentSettings(
        {
          paymentMethodOrder: defaultOrder,
          enabledPaymentMethods: nextEnabled,
        },
        "Reset payment methods to default display order",
        "info"
      );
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
              Checkout Payment Methods &amp; Display Order
            </h2>
          </div>
          <p className="text-xs text-muted">
            Drag rows or use the up and down arrows to change the order shown to
            customers at checkout, and toggle visibility to hide or show any
            payment method. The first enabled method becomes the default
            selection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <span className="px-3.5 py-1.5 rounded-full bg-oat border border-sand text-xs font-semibold text-ink">
            {enabledCount} of {totalCount} active
          </span>
          {isCustomOrder && (
            <button
              type="button"
              disabled={savingId !== null}
              onClick={() => void handleResetOrder()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-sand px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink transition disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Order
            </button>
          )}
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

      {/* Ordered List of Payment Methods */}
      <div className="space-y-3">
        {paymentMethodOrder.map((methodId, idx) => {
          const opt = PAYMENT_OPTIONS_BY_ID[methodId];
          if (!opt) return null;

          const isEnabled = enabledSet.has(opt.id);
          const isLastActive = isEnabled && enabledCount <= 1;
          const isBusy = savingId !== null;
          const isDragging = draggedId === opt.id;
          const isDragOver = dragOverId === opt.id && draggedId !== opt.id;

          return (
            <div
              key={opt.id}
              draggable={!isBusy}
              onDragStart={() => setDraggedId(opt.id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverId !== opt.id) {
                  setDragOverId(opt.id);
                }
              }}
              onDragLeave={() => {
                if (dragOverId === opt.id) {
                  setDragOverId(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                void handleDropOn(opt.id);
              }}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`rounded-3xl bg-white border p-4 sm:p-5 shadow-sm transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isDragOver
                  ? "border-sage ring-2 ring-sage/20"
                  : isEnabled
                    ? "border-sand"
                    : "border-sand/70 bg-oat/35 opacity-80"
              } ${isDragging ? "opacity-50" : ""}`}
            >
              {/* Left: Drag Handle + Position + Brand Logo + Info */}
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="flex items-center gap-1.5 shrink-0 pt-1 sm:pt-0">
                  <span
                    className="cursor-grab active:cursor-grabbing text-muted hover:text-ink p-1"
                    title="Drag to reorder"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <span className="w-6 h-6 rounded-full bg-oat border border-sand text-[11px] font-mono font-bold text-ink flex items-center justify-center">
                    {idx + 1}
                  </span>
                </div>

                {opt.logo}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-ink">{opt.title}</h3>
                    {opt.badge && (
                      <span className="px-2 py-0.5 rounded-md bg-oat text-ink text-[10px] font-semibold border border-sand">
                        {opt.badge}
                      </span>
                    )}
                    {isEnabled &&
                      enabledPaymentMethods[0] === opt.id && (
                        <span className="px-2 py-0.5 rounded-md bg-sage-light text-sage-dark text-[10px] font-bold border border-emerald-200">
                          Default Selected
                        </span>
                      )}
                  </div>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    {opt.desc}
                  </p>
                </div>
              </div>

              {/* Right: Up/Down Order Controls + Visibility Status + Toggle */}
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-sand/70 shrink-0">
                {/* Up / Down Reorder Buttons */}
                <div className="inline-flex items-center rounded-full border border-sand bg-oat/60 p-0.5">
                  <button
                    type="button"
                    disabled={isBusy || idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label={`Move ${opt.title} up`}
                    title="Move up"
                    className="p-1.5 rounded-full text-ink hover:bg-white transition disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || idx === paymentMethodOrder.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label={`Move ${opt.title} down`}
                    title="Move down"
                    className="p-1.5 rounded-full text-ink hover:bg-white transition disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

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
                      Visible
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hidden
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
