"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { formatDate } from "@/lib/commerce";
import type { ContactInquiry, Review } from "@/server/types";

interface InquiriesTabProps {
  inquiries: ContactInquiry[];
  reviews: Review[];
  onToggleInquiryStatus: (
    id: string,
    nextStatus: "new" | "read"
  ) => Promise<void>;
  onDeleteInquiry: (id: string) => Promise<void>;
  onDeleteReview: (id: string) => Promise<void>;
}

export function InquiriesTab({
  inquiries,
  reviews,
  onToggleInquiryStatus,
  onDeleteInquiry,
  onDeleteReview,
}: InquiriesTabProps) {
  const [section, setSection] = useState<"inquiries" | "reviews">("inquiries");
  const [statusFilter, setStatusFilter] = useState<"all" | "new" | "read">("all");
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const unreadCount = useMemo(
    () => inquiries.filter((i) => i.status === "new").length,
    [inquiries]
  );

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== "all" && inq.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inq.name.toLowerCase().includes(q) ||
        inq.email.toLowerCase().includes(q) ||
        inq.phone.toLowerCase().includes(q) ||
        inq.subject.toLowerCase().includes(q) ||
        inq.message.toLowerCase().includes(q)
      );
    });
  }, [inquiries, statusFilter, search]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((rev) => {
      if (!q) return true;
      return (
        rev.authorName.toLowerCase().includes(q) ||
        rev.location.toLowerCase().includes(q) ||
        rev.title.toLowerCase().includes(q) ||
        rev.comment.toLowerCase().includes(q) ||
        rev.productSlug.toLowerCase().includes(q)
      );
    });
  }, [reviews, search]);

  function normalizeWhatsappNumber(phone: string): string {
    const digits = phone.replace(/\D/g, "");
    if (digits.startsWith("0") && digits.length === 10) {
      return `94${digits.slice(1)}`;
    }
    return digits;
  }

  return (
    <div className="space-y-5">
      {/* Sub-tabs & Search */}
      <div className="rounded-3xl bg-white border border-sand p-4 shadow-sm flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSection("inquiries");
              setConfirmDeleteId(null);
            }}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
              section === "inquiries"
                ? "bg-ink text-cream"
                : "bg-oat text-muted hover:text-ink"
            }`}
          >
            Contact Inquiries ({inquiries.length})
            {unreadCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-terracotta text-white text-[10px]">
                {unreadCount} new
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setSection("reviews");
              setConfirmDeleteId(null);
            }}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
              section === "reviews"
                ? "bg-ink text-cream"
                : "bg-oat text-muted hover:text-ink"
            }`}
          >
            Product Reviews ({reviews.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {section === "inquiries" && (
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "new" | "read")
              }
              aria-label="Filter inquiries by read status"
              className="rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-sage"
            >
              <option value="all">All Messages</option>
              <option value="new">Unread ({unreadCount})</option>
              <option value="read">Read ({inquiries.length - unreadCount})</option>
            </select>
          )}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                section === "inquiries"
                  ? "Search inquiries..."
                  : "Search reviews..."
              }
              className="rounded-full border border-sand bg-oat/50 pl-9 pr-4 py-2 text-xs text-ink focus:outline-none focus:border-sage focus:bg-white transition w-56"
            />
          </div>
        </div>
      </div>

      {/* INQUIRIES LIST */}
      {section === "inquiries" && (
        <div className="space-y-4">
          {filteredInquiries.length === 0 ? (
            <div className="rounded-3xl bg-white border border-sand p-12 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-muted mx-auto" />
              <p className="font-serif text-xl font-semibold text-ink">
                No inquiries found
              </p>
              <p className="text-xs text-muted">
                Customer messages submitted via the Contact page appear here.
              </p>
            </div>
          ) : (
            filteredInquiries.map((inq) => {
              const isNew = inq.status === "new";
              const waPhone = normalizeWhatsappNumber(inq.phone);
              const isBusy = busyId === inq.id;

              return (
                <div
                  key={inq.id}
                  className={`rounded-3xl bg-white border p-6 space-y-3 shadow-sm transition ${
                    isNew ? "border-sage/50 ring-1 ring-sage/15" : "border-sand"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isNew
                              ? "bg-terracotta-light text-terracotta-dark border border-rose-200"
                              : "bg-oat text-muted"
                          }`}
                        >
                          {isNew ? "Unread" : "Read"}
                        </span>
                        <h3 className="font-serif text-lg font-semibold text-ink">
                          {inq.subject}
                        </h3>
                      </div>
                      <p className="text-xs font-medium text-sage-dark">
                        From: {inq.name} • {inq.email} • {inq.phone}
                      </p>
                    </div>
                    <span className="text-xs text-muted">
                      {formatDate(inq.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
                    {inq.message}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-sand/70">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: ${inq.subject} — Adaredi`)}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-oat px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-sand transition"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Reply by Email
                      </a>
                      {waPhone.length >= 9 && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${inq.name}, thank you for contacting Adaredi regarding "${inq.subject}".`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-semibold text-sage-dark hover:bg-emerald-100 transition"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyId(inq.id);
                          try {
                            await onToggleInquiryStatus(
                              inq.id,
                              isNew ? "read" : "new"
                            );
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-sand px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-ink transition disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-sage-dark" />
                        {isNew ? "Mark as Read" : "Mark Unread"}
                      </button>

                      {confirmDeleteId === inq.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyId(inq.id);
                              try {
                                await onDeleteInquiry(inq.id);
                              } finally {
                                setBusyId(null);
                                setConfirmDeleteId(null);
                              }
                            }}
                            className="rounded-full bg-rose-600 text-white px-3 py-1.5 text-xs font-semibold hover:bg-rose-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full border border-sand px-3 py-1.5 text-xs font-semibold text-muted"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(inq.id)}
                          className="p-1.5 rounded-full text-muted hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete inquiry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* REVIEWS LIST */}
      {section === "reviews" && (
        <div className="space-y-4">
          {filteredReviews.length === 0 ? (
            <div className="rounded-3xl bg-white border border-sand p-12 text-center">
              <p className="text-sm text-muted">No product reviews found.</p>
            </div>
          ) : (
            filteredReviews.map((rev) => {
              const isBusy = busyId === rev.id;
              return (
                <div
                  key={rev.id}
                  className="rounded-3xl bg-white border border-sand p-5 shadow-sm space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < rev.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-sand"
                              }`}
                            />
                          ))}
                        </div>
                        <h3 className="text-sm font-bold text-ink">
                          {rev.title}
                        </h3>
                      </div>
                      <p className="text-xs text-muted mt-0.5">
                        By <strong className="text-ink">{rev.authorName}</strong>{" "}
                        ({rev.location}) •{" "}
                        <Link
                          href={`/products/${rev.productSlug}`}
                          className="text-sage-dark hover:underline font-medium"
                        >
                          {rev.productSlug}
                        </Link>{" "}
                        • {formatDate(rev.createdAt)}
                      </p>
                    </div>

                    {confirmDeleteId === rev.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setBusyId(rev.id);
                            try {
                              await onDeleteReview(rev.id);
                            } finally {
                              setBusyId(null);
                              setConfirmDeleteId(null);
                            }
                          }}
                          className="rounded-full bg-rose-600 text-white px-3 py-1 text-xs font-semibold hover:bg-rose-700"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-full border border-sand px-3 py-1 text-xs font-semibold text-muted"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rev.id)}
                        className="p-1.5 rounded-full text-muted hover:text-rose-600 hover:bg-rose-50 transition"
                        title="Delete review"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-muted leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
