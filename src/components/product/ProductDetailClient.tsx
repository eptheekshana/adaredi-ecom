"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { KokoLogo, MintpayLogo } from "@/components/payments/PaymentLogos";
import {
  EXTRA_PILLOWCASE_PRICE,
  EXTRA_PILLOWCASE_SLUG,
  EXTRA_PILLOWCASE_VARIANT_ID,
  formatDate,
  formatLKR,
  formatVariantLabel,
  FREE_SHIPPING_THRESHOLD,
  FULLY_COTTON_SPEC,
  getThreeInstallments,
  TWILL_COTTON_SPEC,
} from "@/lib/commerce";
import { ProductCard } from "@/components/product/ProductCard";
import type { BedSize, Product, Review, SheetStyle } from "@/server/types";

interface ProductDetailClientProps {
  product: Product;
  initialReviews: Review[];
  relatedProducts: Product[];
}

export function ProductDetailClient({
  product,
  initialReviews,
  relatedProducts,
}: ProductDetailClientProps) {
  const { addItem, toggleWishlist, isWishlisted, showToast } = useStore();
  const saved = isWishlisted(product.id);

  const hasSheetStyles = useMemo(
    () =>
      product.variants.some((v) => v.sheetStyle === "Flat Set") &&
      product.variants.some((v) => v.sheetStyle === "Fitted Set"),
    [product.variants]
  );

  const [selectedStyle, setSelectedStyle] = useState<SheetStyle>(
    product.variants[0]?.sheetStyle || "Flat Set"
  );
  const [selectedSize, setSelectedSize] = useState<BedSize>(
    product.variants.find((v) => v.size === "Double")?.size ||
      product.variants[0]?.size ||
      "Double"
  );

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [extraPillowQty, setExtraPillowQty] = useState(0);
  const [sizeModalOpen, setSizeModalOpen] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [avgRating, setAvgRating] = useState(product.rating);
  const [reviewCount, setReviewCount] = useState(product.reviewCount);
  const [authorName, setAuthorName] = useState("");
  const [location, setLocation] = useState("");
  const [ratingInput, setRatingInput] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const variantsForStyle = useMemo(() => {
    if (!hasSheetStyles) return product.variants;
    return product.variants.filter((v) => v.sheetStyle === selectedStyle);
  }, [hasSheetStyles, product.variants, selectedStyle]);

  const selectedVariant =
    variantsForStyle.find((v) => v.size === selectedSize) ||
    variantsForStyle[0] ||
    product.variants[0];

  const totalActionPrice =
    selectedVariant.price * quantity +
    extraPillowQty * EXTRA_PILLOWCASE_PRICE;

  function handleAddToCart() {
    if (selectedVariant.stock <= 0) return;

    addItem(
      {
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        image: product.images[0],
        variantId: selectedVariant.id,
        size: selectedVariant.size,
        sheetStyle: selectedVariant.sheetStyle,
        sku: selectedVariant.sku,
        unitPrice: selectedVariant.price,
        regularUnitPrice: selectedVariant.compareAtPrice,
        maxStock: selectedVariant.stock,
      },
      quantity
    );

    if (extraPillowQty > 0 && !product.isAccessory) {
      addItem(
        {
          productId: "prod-13",
          productSlug: EXTRA_PILLOWCASE_SLUG,
          productName: "Extra Matching Pillow Case (Each)",
          image: `/images/products/${EXTRA_PILLOWCASE_SLUG}-1.svg`,
          variantId: EXTRA_PILLOWCASE_VARIANT_ID,
          size: "Standard",
          sheetStyle: "Each",
          sku: "ADR-EPC-EA",
          unitPrice: EXTRA_PILLOWCASE_PRICE,
          maxStock: 150,
        },
        extraPillowQty
      );
      setExtraPillowQty(0);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName,
          location: location || "Sri Lanka",
          rating: ratingInput,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = (await res.json()) as {
        review?: Review;
        rating?: number;
        reviewCount?: number;
        error?: string;
      };

      if (!res.ok || !data.review) {
        showToast(data.error || "Could not submit review.", "error");
        return;
      }

      setReviews((prev) => [data.review!, ...prev]);
      if (data.rating) setAvgRating(data.rating);
      if (data.reviewCount) setReviewCount(data.reviewCount);
      setAuthorName("");
      setLocation("");
      setRatingInput(5);
      setReviewTitle("");
      setReviewComment("");
      showToast("Thank you! Your review has been published.");
    } catch {
      showToast("Network error while submitting review.", "error");
    } finally {
      setSubmittingReview(false);
    }
  }

  const VIEW_LABELS = ["Styled Bed View", "Folded Bundle", "Fabric Swatch"];
  const activeSpecRows =
    product.fabricTier === "fully-cotton"
      ? FULLY_COTTON_SPEC
      : TWILL_COTTON_SPEC;
  const isProductOutOfStock = product.variants.every((v) => v.stock <= 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-muted mb-6 flex flex-wrap items-center gap-2">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-ink">
          Shop Bedding
        </Link>
        <span>/</span>
        <Link
          href={`/collections/${product.fabricTier}`}
          className="hover:text-ink"
        >
          {product.fabricTier === "fully-cotton"
            ? "100% Fully Cotton"
            : "Twill Cotton"}
        </Link>
        <span>/</span>
        <span className="text-ink font-medium truncate">{product.name}</span>
      </nav>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        {/* Left Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-square rounded-[2rem] overflow-hidden bg-oat border border-sand shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.images[activeImage] || product.images[0]}
              alt={`${product.name} - ${VIEW_LABELS[activeImage] || "View"}`}
              className={`w-full h-full object-cover ${
                isProductOutOfStock ? "opacity-75 grayscale-[20%]" : ""
              }`}
            />
            {(isProductOutOfStock || product.badges.length > 0) && (
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                {isProductOutOfStock && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-600 text-white shadow-sm">
                    Out of Stock
                  </span>
                )}
                {product.badges.map((b) => (
                  <span
                    key={b}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-cream/95 text-ink border border-sand shadow-sm"
                  >
                    {b}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {product.images.map((imgUrl, idx) => (
              <button
                key={imgUrl}
                type="button"
                onClick={() => setActiveImage(idx)}
                className={`group rounded-2xl overflow-hidden border-2 transition text-left bg-white ${
                  activeImage === idx
                    ? "border-sage shadow-sm"
                    : "border-sand/80 opacity-80 hover:opacity-100"
                }`}
              >
                <div className="aspect-[4/3] bg-oat overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgUrl}
                    alt={VIEW_LABELS[idx] || `View ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="px-3 py-2 text-[11px] font-semibold text-ink truncate">
                  {VIEW_LABELS[idx] || `Angle ${idx + 1}`}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Right Buy Box */}
        <div className="lg:col-span-5 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3 mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-dark">
                {product.fabricTier === "fully-cotton"
                  ? '100% Fully Cotton • 100" Length'
                  : 'Twill Cotton Collection • 90" Length'}
              </span>
              <a
                href="#reviews"
                className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-sage-dark"
              >
                <Star className="w-4 h-4 fill-gold text-gold" />
                {avgRating.toFixed(1)} ({reviewCount})
              </a>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink leading-tight">
              {product.name}
            </h1>
            {!product.isAccessory && (
              <p className="text-xs sm:text-sm font-serif italic text-sage-dark mt-1">
                (Every set includes 1 Bedsheet &amp; 2 Pillow Cases)
              </p>
            )}
          </div>

          {/* Price Block + Mintpay / Koko 3-Installment Breakdown */}
          <div className="p-4 rounded-2xl bg-oat/80 border border-sand space-y-2.5">
            <div className="flex items-baseline justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-2xl sm:text-3xl font-bold text-ink">
                  {formatLKR(selectedVariant.price)}
                </span>
                {selectedVariant.compareAtPrice &&
                  selectedVariant.compareAtPrice > selectedVariant.price && (
                    <>
                      <span className="text-sm text-muted line-through">
                        {formatLKR(selectedVariant.compareAtPrice)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-900 text-[11px] font-bold">
                        Save{" "}
                        {formatLKR(
                          selectedVariant.compareAtPrice - selectedVariant.price
                        )}
                      </span>
                    </>
                  )}
              </div>
              <span
                className={`text-xs font-semibold ${
                  selectedVariant.stock > 0
                    ? "text-sage-dark"
                    : "text-rose-700"
                }`}
              >
                {formatVariantLabel(
                  selectedVariant.size,
                  selectedVariant.sheetStyle
                )}{" "}
                •{" "}
                {selectedVariant.stock > 0
                  ? `${selectedVariant.stock} in stock`
                  : "Out of stock"}
              </span>
            </div>

            <div className="pt-2.5 border-t border-zinc-200/80 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
              <span>
                or 3 ×{" "}
                <strong className="text-zinc-950 font-bold">
                  {formatLKR(
                    getThreeInstallments(
                      selectedVariant.compareAtPrice &&
                        selectedVariant.compareAtPrice > selectedVariant.price
                        ? selectedVariant.compareAtPrice
                        : selectedVariant.price
                    )[0]
                  )}
                </strong>{" "}
                (0% interest) with
              </span>
              <MintpayLogo size="sm" />
              <span className="text-zinc-400">or</span>
              <KokoLogo size="sm" />
              {selectedVariant.compareAtPrice &&
                selectedVariant.compareAtPrice > selectedVariant.price && (
                  <span className="w-full text-[11px] text-zinc-500">
                    Regular price ({formatLKR(selectedVariant.compareAtPrice)})
                    applies. Rs. 100 discount is excluded for Mintpay &amp; Koko.
                  </span>
                )}
            </div>
          </div>

          {/* 1. Sheet Style Toggle: Flat Set vs Fitted Set */}
          {hasSheetStyles && (
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-ink mb-2">
                1. Choose Sheet Style
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(["Flat Set", "Fitted Set"] as const).map((style) => {
                  const active = selectedStyle === style;
                  const matchingVar = product.variants.find(
                    (v) => v.size === selectedVariant.size && v.sheetStyle === style
                  );
                  return (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setSelectedStyle(style)}
                      className={`p-3 rounded-2xl border text-left transition ${
                        active
                          ? "bg-sage-dark text-cream border-sage-dark shadow-xs"
                          : "bg-white text-ink border-sand hover:border-ink"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{style}</span>
                        {matchingVar && (
                          <span
                            className={`text-xs font-bold ${
                              active ? "text-gold" : "text-sage-dark"
                            }`}
                          >
                            {formatLKR(matchingVar.price)}
                          </span>
                        )}
                      </div>
                      <span
                        className={`block text-[11px] mt-0.5 ${
                          active ? "text-sage-light" : "text-muted"
                        }`}
                      >
                        {style === "Flat Set"
                          ? "Classic drape & tuck"
                          : "360° elastic corners"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Bed Size Selector (Single to Super King) */}
          {!product.isAccessory && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink">
                  2. Select Bed Size
                </span>
                <button
                  type="button"
                  onClick={() => setSizeModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sage-dark hover:underline"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Official Size &amp; Price Chart
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {variantsForStyle.map((v) => {
                  const active = v.size === selectedVariant.size;
                  const out = v.stock <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={out}
                      onClick={() => {
                        setSelectedSize(v.size);
                        setQuantity(1);
                      }}
                      className={`py-2.5 px-2 rounded-2xl border text-center transition ${
                        active
                          ? "bg-ink text-cream border-ink shadow-xs"
                          : out
                            ? "bg-oat/50 text-muted/50 border-sand cursor-not-allowed line-through"
                            : "bg-white text-ink border-sand hover:border-ink"
                      }`}
                    >
                      <span className="block text-xs font-bold leading-tight">
                        {v.size}
                      </span>
                      {v.bedSize && (
                        <span
                          className={`block text-[10px] mt-0.5 ${
                            active ? "text-gold" : "text-muted"
                          }`}
                        >
                          {v.bedSize}
                        </span>
                      )}
                      <span
                        className={`block text-[11px] font-semibold mt-0.5 ${
                          active ? "text-cream" : "text-sage-dark"
                        }`}
                      >
                        {formatLKR(v.price)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 px-3.5 py-2 rounded-xl bg-white border border-sand/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted">
                  Bed Size:{" "}
                  <strong className="text-ink">
                    {selectedVariant.bedSize || "Standard"}
                  </strong>
                </span>
                <span className="text-muted">
                  Sheet Size:{" "}
                  <strong className="text-ink">
                    {selectedVariant.sheetSize || selectedVariant.dimensions}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* 3. Optional Extra Pillow Cases (Rs. 220 Each) */}
          {!product.isAccessory && (
            <div className="p-3.5 rounded-2xl bg-sage-light/60 border border-sage/25 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink">
                  Add Extra Matching Pillow Cases:{" "}
                  <span className="text-sage-dark">
                    {formatLKR(EXTRA_PILLOWCASE_PRICE)} (Each)
                  </span>
                </p>
                <p className="text-[11px] text-muted">
                  2 pillow cases are already included free with your set.
                </p>
              </div>
              <div className="inline-flex items-center rounded-full border border-sage/30 bg-white">
                <button
                  type="button"
                  onClick={() => setExtraPillowQty((q) => Math.max(0, q - 1))}
                  className="p-1.5 text-ink hover:text-sage-dark"
                  aria-label="Remove extra pillow case"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-2.5 text-xs font-bold text-ink">
                  +{extraPillowQty}
                </span>
                <button
                  type="button"
                  onClick={() => setExtraPillowQty((q) => Math.min(20, q + 1))}
                  className="p-1.5 text-ink hover:text-sage-dark"
                  aria-label="Add extra pillow case"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <div className="inline-flex items-center justify-between rounded-full border border-sand bg-white px-3 py-2 sm:w-32">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-1.5 text-ink hover:text-sage-dark"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-ink">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(selectedVariant.stock, q + 1))
                }
                className="p-1.5 text-ink hover:text-sage-dark"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={selectedVariant.stock <= 0}
              onClick={handleAddToCart}
              className="flex-1 rounded-full bg-ink text-cream py-3.5 px-6 text-sm font-semibold hover:bg-sage-dark transition flex items-center justify-center gap-2.5 disabled:opacity-50"
            >
              <ShoppingBag className="w-4 h-4" />
              {selectedVariant.stock > 0
                ? `Add to Bag - ${formatLKR(totalActionPrice)}`
                : "Out of Stock"}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              aria-label="Save to wishlist"
              className={`rounded-full p-3.5 border transition flex items-center justify-center ${
                saved
                  ? "bg-terracotta text-cream border-terracotta"
                  : "bg-white text-ink border-sand hover:border-ink"
              }`}
            >
              <Heart className={`w-5 h-5 ${saved ? "fill-current" : ""}`} />
            </button>
          </div>

          <p className="text-sm text-muted leading-relaxed">
            {product.description}
          </p>

          {/* Shipping & COD Trust Box */}
          <div className="rounded-2xl bg-white border border-sand p-4 space-y-2 text-xs text-muted">
            <div className="flex items-center gap-2.5 text-ink font-medium">
              <Truck className="w-4 h-4 text-sage-dark shrink-0" />
              <span>
                Colombo: Rs. 420 (1–2 days) • Islandwide: Rs. 500 (2–4 days)
                (Rs. 550)
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-gold shrink-0" />
              <span>
                Free Islandwide Delivery over{" "}
                <strong className="text-ink">
                  {formatLKR(FREE_SHIPPING_THRESHOLD)}
                </strong>
                {product.fabricTier === "twill-cotton" && !product.isAccessory
                  ? " • Includes Rs. 100 Twill Cotton discount!"
                  : "."}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-sage-dark shrink-0" />
              <span>
                Cash on Delivery (COD), Mintpay, Koko, Bank Transfer &amp; Card
                accepted.
              </span>
            </div>
          </div>

          {/* What's Included & Care Specs */}
          <div className="space-y-4 pt-2 border-t border-sand">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink mb-2">
                What&apos;s Included
              </h3>
              <ul className="space-y-1.5 text-sm text-muted">
                {product.whatsIncluded.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-sage-dark shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink mb-2">
                Fabric Care Instructions
              </h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-muted">
                {product.careInstructions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section id="reviews" className="mt-20 pt-14 border-t border-sand">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Write a Review */}
          <div className="lg:col-span-5">
            <span className="text-xs uppercase tracking-[0.2em] font-semibold text-sage-dark">
              Verified Sleepers
            </span>
            <h2 className="font-serif text-3xl font-semibold text-ink mt-1">
              Customer Reviews ({reviewCount})
            </h2>
            <div className="flex items-center gap-2 mt-2 mb-6">
              <div className="flex text-gold">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="w-5 h-5 fill-current" />
                ))}
              </div>
              <span className="text-lg font-bold text-ink">
                {avgRating.toFixed(1)} out of 5
              </span>
            </div>

            <form
              onSubmit={handleSubmitReview}
              className="p-6 rounded-3xl bg-white border border-sand shadow-card space-y-4"
            >
              <h3 className="font-serif text-2xl font-semibold text-ink">
                Share Your Experience
              </h3>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Your Rating
                </label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingInput(star)}
                      className="p-1"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= ratingInput
                            ? "fill-gold text-gold"
                            : "text-sand"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Kavindi Silva"
                    className="w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm focus:outline-none focus:border-sage"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Town / City
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Maharagama"
                    className="w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm focus:outline-none focus:border-sage"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Review Headline *
                </label>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="So soft and cool at night!"
                  className="w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm focus:outline-none focus:border-sage"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted mb-1">
                  Your Review *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How was the cotton quality, fit, and delivery?"
                  className="w-full rounded-xl border border-sand px-3.5 py-2.5 text-sm focus:outline-none focus:border-sage"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-full bg-ink text-cream py-3 text-sm font-semibold hover:bg-sage-dark transition disabled:opacity-60"
              >
                {submittingReview ? "Publishing..." : "Submit Review"}
              </button>
            </form>
          </div>

          {/* Review Cards */}
          <div className="lg:col-span-7 space-y-4">
            {reviews.length === 0 ? (
              <div className="rounded-3xl bg-white border border-sand p-8 text-center text-muted text-sm">
                Be the first to review this Adaredi bedding set!
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-3xl bg-white border border-sand p-6 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-gold">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-xs text-muted">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                  <h4 className="font-serif text-xl font-semibold text-ink">
                    {rev.title}
                  </h4>
                  <p className="text-sm text-muted leading-relaxed">
                    {rev.comment}
                  </p>
                  <div className="pt-2 flex items-center gap-2 text-xs">
                    <span className="font-semibold text-ink">
                      {rev.authorName}
                    </span>
                    <span className="text-muted">• {rev.location}</span>
                    <span className="px-2 py-0.5 rounded-full bg-sage-light text-sage-dark font-medium">
                      Verified
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-14 border-t border-sand">
          <h2 className="font-serif text-3xl font-semibold text-ink mb-8">
            Pair With More from Adaredi
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Official Adaredi Size & Price Modal */}
      {sizeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSizeModalOpen(false)}
            className="fixed inset-0 bg-ink/55 backdrop-blur-xs"
          />
          <div className="relative z-10 max-w-2xl w-full rounded-3xl bg-cream border border-sand p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-widest text-sage-dark font-semibold">
                  adaredi.com • Official Size &amp; Price List
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
                  {product.fabricTier === "fully-cotton"
                    ? "100% Fully Cotton Collection"
                    : "Twill Cotton Collection (Special Discount)"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSizeModalOpen(false)}
                className="p-2 rounded-full hover:bg-oat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-sage-dark">
              (Every set includes 1 Bedsheet &amp; 2 Pillow Cases)
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-sand text-muted">
                    <th className="py-2.5 pr-3">Size</th>
                    <th className="py-2.5 pr-3">Bed Size</th>
                    <th className="py-2.5 pr-3">Sheet Size</th>
                    <th className="py-2.5 pr-3">Flat Set</th>
                    <th className="py-2.5">Fitted Set</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/70 text-ink">
                  {activeSpecRows.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2.5 font-semibold">{row.size}</td>
                      <td className="py-2.5">{row.bedSize}</td>
                      <td className="py-2.5">{row.sheetSize}</td>
                      <td className="py-2.5 font-semibold">
                        {formatLKR(row.flatPrice)}
                      </td>
                      <td className="py-2.5 font-semibold text-sage-dark">
                        {formatLKR(row.fittedPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pt-2 border-t border-sand flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink">
                Extra Pillow Case: {formatLKR(EXTRA_PILLOWCASE_PRICE)} (Each)
              </span>
              <Link
                href="/size-guide"
                onClick={() => setSizeModalOpen(false)}
                className="font-semibold text-sage-dark hover:underline"
              >
                View Both Official Charts →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
