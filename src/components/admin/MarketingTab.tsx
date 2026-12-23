"use client";

import React, { useMemo, useState } from "react";
import {
  Copy,
  Download,
  Mail,
  Plus,
  Search,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { formatDate, formatLKR } from "@/lib/commerce";
import type { NewsletterSubscriber, PromoCode } from "@/server/types";
import { type AdminCustomer, downloadCsv } from "./types";

interface MarketingTabProps {
  promoCodes: PromoCode[];
  subscribers: NewsletterSubscriber[];
  customers: AdminCustomer[];
  onCreatePromo: (payload: {
    code: string;
    description: string;
    discountType: PromoCode["discountType"];
    value: number;
    minSubtotal: number;
    active: boolean;
  }) => Promise<boolean>;
  onTogglePromo: (code: string, active: boolean) => Promise<void>;
  onDeletePromo: (code: string) => Promise<void>;
  onRemoveSubscriber: (email: string) => Promise<void>;
  onCopySuccess: (msg: string) => void;
}

export function MarketingTab({
  promoCodes,
  subscribers,
  customers,
  onCreatePromo,
  onTogglePromo,
  onDeletePromo,
  onRemoveSubscriber,
  onCopySuccess,
}: MarketingTabProps) {
  const [section, setSection] = useState<
    "promos" | "subscribers" | "customers"
  >("promos");
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  // Create promo form
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] =
    useState<PromoCode["discountType"]>("percentage");
  const [value, setValue] = useState(10);
  const [minSubtotal, setMinSubtotal] = useState(3000);
  const [creatingPromo, setCreatingPromo] = useState(false);

  const filteredSubscribers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) => s.email.toLowerCase().includes(q));
  }, [subscribers, search]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
    );
  }, [customers, search]);

  async function handleCreatePromo(e: React.FormEvent) {
    e.preventDefault();
    setCreatingPromo(true);
    try {
      const ok = await onCreatePromo({
        code: code.trim().toUpperCase(),
        description: description.trim(),
        discountType,
        value: discountType === "freeship" ? 0 : Number(value),
        minSubtotal: Number(minSubtotal),
        active: true,
      });
      if (ok) {
        setCode("");
        setDescription("");
        setShowPromoForm(false);
      }
    } finally {
      setCreatingPromo(false);
    }
  }

  function handleExportSubscribers() {
    downloadCsv(
      `adaredi-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Email", "Subscribed At"],
      filteredSubscribers.map((s) => [s.email, s.subscribedAt])
    );
  }

  async function handleCopyEmails() {
    const list = filteredSubscribers.map((s) => s.email).join(", ");
    if (!list) return;
    try {
      await navigator.clipboard.writeText(list);
      onCopySuccess(`Copied ${filteredSubscribers.length} subscriber email(s)`);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="rounded-3xl bg-white border border-sand p-4 shadow-sm flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSection("promos");
              setConfirmDelete(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
              section === "promos"
                ? "bg-ink text-cream"
                : "bg-oat text-muted hover:text-ink"
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            Promo Codes ({promoCodes.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSection("subscribers");
              setConfirmDelete(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
              section === "subscribers"
                ? "bg-ink text-cream"
                : "bg-oat text-muted hover:text-ink"
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Newsletter ({subscribers.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSection("customers");
              setConfirmDelete(null);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
              section === "customers"
                ? "bg-ink text-cream"
                : "bg-oat text-muted hover:text-ink"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Customers ({customers.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {section === "promos" ? (
            <button
              type="button"
              onClick={() => setShowPromoForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-sage text-cream px-4 py-2 text-xs font-semibold hover:bg-sage-dark transition"
            >
              <Plus className="w-4 h-4" />
              {showPromoForm ? "Close Form" : "New Promo Code"}
            </button>
          ) : (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    section === "subscribers"
                      ? "Filter emails..."
                      : "Search customers..."
                  }
                  className="rounded-full border border-sand bg-oat/50 pl-9 pr-4 py-2 text-xs text-ink focus:outline-none focus:border-sage focus:bg-white transition w-52"
                />
              </div>
              {section === "subscribers" && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmails()}
                    disabled={filteredSubscribers.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink disabled:opacity-40"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Emails
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSubscribers}
                    disabled={filteredSubscribers.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-full bg-oat border border-sand px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* PROMO CODES */}
      {section === "promos" && (
        <div className="space-y-4">
          {showPromoForm && (
            <form
              onSubmit={handleCreatePromo}
              className="rounded-3xl bg-white border border-sand p-6 shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Code *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="AVURUDU10"
                  className="w-full rounded-xl border border-sand px-3 py-2 text-sm font-mono uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-muted mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="10% off orders above Rs. 3,000"
                  className="w-full rounded-xl border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Discount Type
                </label>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as PromoCode["discountType"])
                  }
                  className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (LKR)</option>
                  <option value="freeship">Free Delivery</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    {discountType === "percentage"
                      ? "% Off"
                      : discountType === "fixed"
                        ? "Rs. Off"
                        : "Value"}
                  </label>
                  <input
                    type="number"
                    disabled={discountType === "freeship"}
                    min={discountType === "freeship" ? 0 : 1}
                    max={discountType === "percentage" ? 90 : undefined}
                    value={discountType === "freeship" ? 0 : value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full rounded-xl border border-sand px-2.5 py-2 text-sm disabled:bg-oat"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Min (Rs.)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minSubtotal}
                    onChange={(e) => setMinSubtotal(Number(e.target.value))}
                    className="w-full rounded-xl border border-sand px-2.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                <button
                  type="submit"
                  disabled={creatingPromo}
                  className="rounded-full bg-ink text-cream px-6 py-2 text-xs font-semibold hover:bg-sage-dark disabled:opacity-50"
                >
                  {creatingPromo ? "Creating..." : "Create Promo Code"}
                </button>
              </div>
            </form>
          )}

          {promoCodes.length === 0 ? (
            <div className="rounded-3xl bg-white border border-sand p-12 text-center space-y-2">
              <Tag className="w-8 h-8 text-muted mx-auto" />
              <p className="font-serif text-xl font-semibold text-ink">
                No promo codes configured
              </p>
              <p className="text-xs text-muted">
                Create percentage, fixed LKR, or free-delivery codes for
                seasonal campaigns. Note: promo codes do not stack with Mintpay
                or Koko Pay BNPL.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-sand overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-oat border-b border-sand text-xs uppercase text-muted">
                    <tr>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">Benefit</th>
                      <th className="py-3 px-4">Min Subtotal</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/70">
                    {promoCodes.map((pr) => (
                      <tr key={pr.code} className="hover:bg-oat/30">
                        <td className="py-3 px-4">
                          <span className="font-mono font-bold text-ink">
                            {pr.code}
                          </span>
                          <p className="text-xs text-muted">{pr.description}</p>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-ink">
                          {pr.discountType === "percentage"
                            ? `${pr.value}% Off`
                            : pr.discountType === "fixed"
                              ? `${formatLKR(pr.value)} Off`
                              : "Free Islandwide Delivery"}
                        </td>
                        <td className="py-3 px-4 text-xs text-muted">
                          {pr.minSubtotal > 0
                            ? formatLKR(pr.minSubtotal)
                            : "No minimum"}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => void onTogglePromo(pr.code, !pr.active)}
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              pr.active
                                ? "bg-sage-light text-sage-dark border border-emerald-200"
                                : "bg-oat text-muted"
                            }`}
                          >
                            {pr.active ? "Active" : "Paused"}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {confirmDelete === pr.code ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeletePromo(pr.code);
                                  setConfirmDelete(null);
                                }}
                                className="rounded-full bg-rose-600 text-white px-3 py-1 text-xs font-semibold"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete(null)}
                                className="rounded-full border border-sand px-2.5 py-1 text-xs text-muted"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(pr.code)}
                              className="p-1.5 text-muted hover:text-rose-600"
                              title="Delete promo code"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBSCRIBERS */}
      {section === "subscribers" && (
        <div className="rounded-3xl bg-white border border-sand overflow-hidden shadow-sm">
          {filteredSubscribers.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">
              No newsletter subscribers found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-oat border-b border-sand text-xs uppercase text-muted">
                  <tr>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Subscribed On</th>
                    <th className="py-3 px-4 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {filteredSubscribers.map((sub) => (
                    <tr key={sub.email} className="hover:bg-oat/30">
                      <td className="py-3 px-4 font-medium text-ink">
                        {sub.email}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted">
                        {formatDate(sub.subscribedAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => void onRemoveSubscriber(sub.email)}
                          className="p-1.5 text-muted hover:text-rose-600"
                          title="Remove subscriber"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CUSTOMERS */}
      {section === "customers" && (
        <div className="rounded-3xl bg-white border border-sand overflow-hidden shadow-sm">
          {filteredCustomers.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">
              No registered users found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-oat border-b border-sand text-xs uppercase text-muted">
                  <tr>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4">Total Spend</th>
                    <th className="py-3 px-4">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70">
                  {filteredCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-oat/30">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-ink">{c.name}</p>
                        <p className="text-xs text-muted">{c.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-muted">
                        {c.phone || "-"}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            c.role === "admin"
                              ? "bg-sage-light text-sage-dark border border-emerald-200"
                              : "bg-oat text-muted"
                          }`}
                        >
                          {c.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-ink">
                        {c.orderCount}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-ink">
                        {formatLKR(c.totalSpent)}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted">
                        {formatDate(c.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
