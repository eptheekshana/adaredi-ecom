"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Boxes,
  CheckCircle2,
  Edit3,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  formatLKR,
  formatVariantLabel,
  FULLY_COTTON_SPEC,
  getMinPrice,
  getTotalStock,
  TWILL_COTTON_SPEC,
} from "@/lib/commerce";
import type {
  BedSize,
  Collection,
  FabricTier,
  Product,
  ProductVariant,
  SheetStyle,
} from "@/server/types";

interface ProductsTabProps {
  products: Product[];
  collections: Collection[];
  onCreateProduct: (payload: Record<string, unknown>) => Promise<boolean>;
  onUpdateProduct: (
    slug: string,
    payload: Record<string, unknown>
  ) => Promise<boolean>;
  onDeleteProduct: (slug: string, name: string) => Promise<boolean>;
  onNotify: (message: string, type?: "success" | "error" | "info") => void;
}

const BED_SIZES: BedSize[] = [
  "Single",
  "Double",
  "Queen",
  "King",
  "Super King",
  "Standard",
];

const SHEET_STYLES: SheetStyle[] = ["Flat Set", "Fitted Set", "Each"];

function sizeCode(size: BedSize): string {
  switch (size) {
    case "Single":
      return "SG";
    case "Double":
      return "DB";
    case "Queen":
      return "QN";
    case "King":
      return "KG";
    case "Super King":
      return "SK";
    default:
      return "ST";
  }
}

function buildOfficialPresetVariants(
  name: string,
  tier: FabricTier,
  defaultStock: number
): ProductVariant[] {
  const table = tier === "fully-cotton" ? FULLY_COTTON_SPEC : TWILL_COTTON_SPEC;
  const cleanPrefix =
    name
      .replace(/[^A-Za-z0-9]/g, "")
      .slice(0, 4)
      .toUpperCase() || "NEW";
  const uniq = String(Date.now()).slice(-4);
  const code = `${cleanPrefix}${uniq}`;
  const variants: ProductVariant[] = [];

  table.forEach((row) => {
    const slugSize = row.size.toLowerCase().replace(/\s+/g, "-");
    const sCode = sizeCode(row.size);
    variants.push({
      id: `${code.toLowerCase()}-${slugSize}-flat`,
      size: row.size,
      sheetStyle: "Flat Set",
      bedSize: row.bedSize,
      sheetSize: row.sheetSize,
      sku: `ADR-${code}-${sCode}-FL`,
      dimensions: `Bed ${row.bedSize} • Sheet ${row.sheetSize} • 1 Bedsheet & 2 Pillow Cases`,
      price: row.flatPrice,
      ...(row.flatCompareAt ? { compareAtPrice: row.flatCompareAt } : {}),
      stock: defaultStock,
    });
    variants.push({
      id: `${code.toLowerCase()}-${slugSize}-fitted`,
      size: row.size,
      sheetStyle: "Fitted Set",
      bedSize: row.bedSize,
      sheetSize: row.sheetSize,
      sku: `ADR-${code}-${sCode}-FT`,
      dimensions: `Bed ${row.bedSize} • Sheet ${row.sheetSize} (Elastic Fitted) • 1 Bedsheet & 2 Pillow Cases`,
      price: row.fittedPrice,
      ...(row.fittedCompareAt ? { compareAtPrice: row.fittedCompareAt } : {}),
      stock: defaultStock,
    });
  });

  return variants;
}

interface ProductFormState {
  name: string;
  subtitle: string;
  description: string;
  collectionSlug: string;
  fabricTier: FabricTier;
  fabric: string;
  threadCount: number;
  weave: string;
  colorName: string;
  colorHex: string;
  badgesText: string;
  images: string[];
  featured: boolean;
  bestseller: boolean;
  variants: ProductVariant[];
}

function makeEmptyForm(defaultCollection: string): ProductFormState {
  return {
    name: "",
    subtitle: "",
    description: "",
    collectionSlug: defaultCollection,
    fabricTier: defaultCollection === "fully-cotton" ? "fully-cotton" : "twill-cotton",
    fabric: "Twill Cotton",
    threadCount: 260,
    weave: "Twill Weave",
    colorName: "Ivory Sage",
    colorHex: "#5F7161",
    badgesText: "New Arrival",
    images: [],
    featured: true,
    bestseller: false,
    variants: buildOfficialPresetVariants("NEW", "twill-cotton", 15),
  };
}

function productToForm(p: Product): ProductFormState {
  return {
    name: p.name,
    subtitle: p.subtitle,
    description: p.description,
    collectionSlug: p.collectionSlug,
    fabricTier: p.fabricTier,
    fabric: p.fabric,
    threadCount: p.threadCount,
    weave: p.weave,
    colorName: p.colorName,
    colorHex: p.colorHex,
    badgesText: p.badges.join(", "),
    images: [...p.images],
    featured: p.featured,
    bestseller: p.bestseller,
    variants: p.variants.map((v) => ({ ...v })),
  };
}

export function ProductsTab({
  products,
  collections,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onNotify,
}: ProductsTabProps) {
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState<
    "all" | "low" | "out" | "featured" | "bestseller"
  >("all");
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [expandedStockSlug, setExpandedStockSlug] = useState<string | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [savingStockSlug, setSavingStockSlug] = useState<string | null>(null);

  // Modal state for Create / Edit
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(() =>
    makeEmptyForm(collections[0]?.slug || "twill-cotton")
  );
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (
        collectionFilter !== "all" &&
        p.collectionSlug !== collectionFilter &&
        p.fabricTier !== collectionFilter
      ) {
        return false;
      }
      if (stockFilter === "low" && !p.variants.some((v) => v.stock <= 5)) {
        return false;
      }
      if (stockFilter === "out" && !p.variants.some((v) => v.stock === 0)) {
        return false;
      }
      if (stockFilter === "featured" && !p.featured) return false;
      if (stockFilter === "bestseller" && !p.bestseller) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.colorName.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))
      );
    });
  }, [products, search, collectionFilter, stockFilter]);

  function openCreateModal() {
    setEditingSlug(null);
    setManualImageUrl("");
    setForm(makeEmptyForm(collections[0]?.slug || "twill-cotton"));
    setModalMode("create");
  }

  function openEditModal(p: Product) {
    setEditingSlug(p.slug);
    setManualImageUrl("");
    setForm(productToForm(p));
    setModalMode("edit");
  }

  function closeModal() {
    setModalMode(null);
    setEditingSlug(null);
    setManualImageUrl("");
    setDragActive(false);
  }

  async function handleUploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploadingImages(true);
    try {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file);
      }

      const res = await fetch("/api/admin/uploads", {
        method: "POST",
        body: formData,
      });

      const json = (await res.json().catch(() => ({}))) as {
        urls?: string[];
        error?: string;
      };

      if (!res.ok || !json.urls) {
        onNotify(json.error || "Failed to upload photo(s).", "error");
        return;
      }

      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...json.urls!],
      }));
      onNotify(
        `Uploaded ${json.urls.length} ${json.urls.length === 1 ? "photo" : "photos"}`
      );
    } catch {
      onNotify("Network error while uploading photo(s).", "error");
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleAddManualUrl() {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith("/") &&
      !trimmed.startsWith("http://") &&
      !trimmed.startsWith("https://")
    ) {
      onNotify(
        "Image URL must start with /, http://, or https://",
        "error"
      );
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: prev.images.includes(trimmed)
        ? prev.images
        : [...prev.images, trimmed],
    }));
    setManualImageUrl("");
  }

  function handleRemoveImage(idx: number) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  }

  function handleMoveImage(idx: number, direction: -1 | 1) {
    setForm((prev) => {
      const target = idx + direction;
      if (target < 0 || target >= prev.images.length) return prev;
      const next = [...prev.images];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, images: next };
    });
  }

  function updateVariantField(
    idx: number,
    patch: Partial<ProductVariant>
  ) {
    setForm((prev) => {
      const next = [...prev.variants];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, variants: next };
    });
  }

  function addBlankVariant() {
    const uniq = String(Date.now()).slice(-4);
    const prefix =
      form.name
        .replace(/[^A-Za-z0-9]/g, "")
        .slice(0, 4)
        .toUpperCase() || "NEW";
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        {
          id: `var-${Date.now()}-${prev.variants.length}`,
          size: "Queen",
          sheetStyle: "Flat Set",
          sku: `ADR-${prefix}-${uniq}-${prev.variants.length + 1}`,
          dimensions: 'Bed 6 x 5 ft • Sheet 90 x 90" • 1 Bedsheet & 2 Pillow Cases',
          price: 1650,
          stock: 15,
        },
      ],
    }));
  }

  function removeVariant(idx: number) {
    setForm((prev) => {
      if (prev.variants.length <= 1) return prev;
      return {
        ...prev,
        variants: prev.variants.filter((_, i) => i !== idx),
      };
    });
  }

  async function handleSubmitProduct(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const images = form.images.map((s) => s.trim()).filter(Boolean);
      const badges = form.badgesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const cleanedVariants = form.variants.map((v) => ({
        ...v,
        price: Number(v.price),
        stock: Number(v.stock),
        ...(v.compareAtPrice && Number(v.compareAtPrice) > 0
          ? { compareAtPrice: Number(v.compareAtPrice) }
          : { compareAtPrice: undefined }),
      }));

      const payload = {
        name: form.name.trim(),
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        collectionSlug: form.collectionSlug,
        fabricTier: form.fabricTier,
        fabric: form.fabric.trim(),
        threadCount: Number(form.threadCount),
        weave: form.weave.trim(),
        colorName: form.colorName.trim(),
        colorHex: form.colorHex.trim() || "#5F7161",
        images: images.length > 0 ? images : undefined,
        badges,
        featured: form.featured,
        bestseller: form.bestseller,
        variants: cleanedVariants,
      };

      const ok =
        modalMode === "edit" && editingSlug
          ? await onUpdateProduct(editingSlug, payload)
          : await onCreateProduct(payload);

      if (ok) {
        closeModal();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveQuickStock(p: Product) {
    setSavingStockSlug(p.slug);
    try {
      const updatedVariants = p.variants.map((v) => ({
        ...v,
        stock:
          stockDrafts[v.id] !== undefined
            ? Math.max(0, Math.floor(stockDrafts[v.id]))
            : v.stock,
      }));
      const ok = await onUpdateProduct(p.slug, { variants: updatedVariants });
      if (ok) {
        setExpandedStockSlug(null);
      }
    } finally {
      setSavingStockSlug(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-3xl bg-white border border-sand p-4 shadow-sm flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, fabric, colorway, or SKU..."
            className="w-full rounded-full border border-sand bg-oat/50 pl-10 pr-4 py-2 text-xs text-ink focus:outline-none focus:border-sage focus:bg-white transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value)}
            aria-label="Filter by collection"
            className="rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-sage"
          >
            <option value="all">All Collections</option>
            {collections.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) =>
              setStockFilter(
                e.target.value as
                  | "all"
                  | "low"
                  | "out"
                  | "featured"
                  | "bestseller"
              )
            }
            aria-label="Filter by stock or tag"
            className="rounded-full border border-sand bg-white px-3.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-sage"
          >
            <option value="all">All Items ({products.length})</option>
            <option value="low">Low Stock (≤ 5)</option>
            <option value="out">Out of Stock</option>
            <option value="featured">Featured Only</option>
            <option value="bestseller">Bestsellers Only</option>
          </select>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-sage text-cream px-5 py-2 text-xs font-semibold hover:bg-sage-dark transition"
          >
            <Plus className="w-4 h-4" />
            Add New Bedding Set
          </button>
        </div>
      </div>

      {/* Product Table */}
      <div className="rounded-3xl bg-white border border-sand overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-oat border-b border-sand text-xs uppercase text-muted">
              <tr>
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Collection</th>
                <th className="py-3.5 px-4">From Price</th>
                <th className="py-3.5 px-4">Inventory</th>
                <th className="py-3.5 px-4">Tags</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/70">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-muted"
                  >
                    No products match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const totalStock = getTotalStock(p);
                  const isOutOfStock = totalStock <= 0;
                  const lowCount = p.variants.filter(
                    (v) => v.stock > 0 && v.stock <= 5
                  ).length;
                  const outVariantCount = p.variants.filter(
                    (v) => v.stock <= 0
                  ).length;
                  const isStockOpen = expandedStockSlug === p.slug;
                  const maxPrice = p.variants.length
                    ? Math.max(...p.variants.map((v) => v.price))
                    : 0;
                  const minPrice = getMinPrice(p);

                  return (
                    <React.Fragment key={p.id}>
                      <tr className="hover:bg-oat/30">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-oat border border-sand overflow-hidden shrink-0">
                              {p.images[0] ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={p.images[0]}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-muted">
                                  <Boxes className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/products/${p.slug}`}
                                className="font-semibold text-ink hover:text-sage-dark line-clamp-1"
                              >
                                {p.name}
                              </Link>
                              <p className="text-xs text-muted flex items-center gap-1.5">
                                <span
                                  className="inline-block w-2.5 h-2.5 rounded-full border border-sand"
                                  style={{ backgroundColor: p.colorHex }}
                                />
                                {p.fabric} • {p.variants.length} variants
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs capitalize text-muted">
                          {p.collectionSlug.replace(/-/g, " ")}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="font-semibold text-ink">
                            {formatLKR(minPrice)}
                          </p>
                          {maxPrice > minPrice && (
                            <p className="text-[11px] text-muted">
                              up to {formatLKR(maxPrice)}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              if (isStockOpen) {
                                setExpandedStockSlug(null);
                              } else {
                                const initial: Record<string, number> = {};
                                p.variants.forEach((v) => {
                                  initial[v.id] = v.stock;
                                });
                                setStockDrafts((prev) => ({
                                  ...prev,
                                  ...initial,
                                }));
                                setExpandedStockSlug(p.slug);
                              }
                            }}
                            className="text-left group"
                            title="Click to adjust variant stock"
                          >
                            {isOutOfStock ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[11px]">
                                <Ban className="w-3 h-3" />
                                Out of Stock
                              </span>
                            ) : (
                              <>
                                <span className="font-semibold text-ink group-hover:text-sage-dark underline decoration-dotted">
                                  {totalStock} units
                                </span>
                                {(lowCount > 0 || outVariantCount > 0) && (
                                  <span className="block text-[11px] text-amber-700 inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" />
                                    {outVariantCount > 0
                                      ? `${outVariantCount} sold out`
                                      : `${lowCount} low`}
                                  </span>
                                )}
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateProduct(p.slug, {
                                  setAllStock: isOutOfStock ? 15 : 0,
                                })
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                                isOutOfStock
                                  ? "bg-rose-100 text-rose-700 border border-rose-200 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200"
                                  : "bg-oat text-muted hover:bg-rose-50 hover:text-rose-700"
                              }`}
                              title={
                                isOutOfStock
                                  ? "Click to restock all sizes (15 each)"
                                  : "Click to mark entire product out of stock"
                              }
                            >
                              {isOutOfStock ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  Mark In Stock
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3 h-3" />
                                  Set Out of Stock
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateProduct(p.slug, {
                                  bestseller: !p.bestseller,
                                })
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                                p.bestseller
                                  ? "bg-sage-light text-sage-dark border border-emerald-200"
                                  : "bg-oat text-muted hover:text-ink"
                              }`}
                              title="Toggle Bestseller"
                            >
                              <Star className="w-3 h-3" />
                              Bestseller
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateProduct(p.slug, {
                                  featured: !p.featured,
                                })
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                                p.featured
                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                  : "bg-oat text-muted hover:text-ink"
                              }`}
                              title="Toggle Featured"
                            >
                              <Sparkles className="w-3 h-3" />
                              Featured
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {confirmDeleteSlug === p.slug ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteProduct(p.slug, p.name);
                                  setConfirmDeleteSlug(null);
                                }}
                                className="rounded-full bg-rose-600 text-white px-3 py-1 text-xs font-semibold hover:bg-rose-700"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSlug(null)}
                                className="rounded-full border border-sand px-2.5 py-1 text-xs font-semibold text-muted"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-oat transition"
                                title="Edit product & variants"
                                aria-label={`Edit ${p.name}`}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSlug(p.slug)}
                                className="p-1.5 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50 transition"
                                title="Delete product"
                                aria-label={`Delete ${p.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>

                      {/* Inline Quick Stock Editor Row */}
                      {isStockOpen && (
                        <tr className="bg-oat/50">
                          <td colSpan={6} className="p-4">
                            <div className="rounded-2xl bg-white border border-sand p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-bold text-ink">
                                  Quick Stock Editor: {p.name}
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const zeroed: Record<string, number> = {};
                                      p.variants.forEach((v) => {
                                        zeroed[v.id] = 0;
                                      });
                                      setStockDrafts((prev) => ({
                                        ...prev,
                                        ...zeroed,
                                      }));
                                    }}
                                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                  >
                                    <Ban className="w-3 h-3" />
                                    Set All to 0
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const restocked: Record<string, number> = {};
                                      p.variants.forEach((v) => {
                                        restocked[v.id] =
                                          (stockDrafts[v.id] ?? v.stock) + 15;
                                      });
                                      setStockDrafts((prev) => ({
                                        ...prev,
                                        ...restocked,
                                      }));
                                    }}
                                    className="rounded-full border border-emerald-200 bg-sage-light px-3 py-1 text-[11px] font-semibold text-sage-dark hover:bg-emerald-100"
                                  >
                                    +15 All
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setExpandedStockSlug(null)}
                                    className="text-xs font-semibold text-muted hover:text-ink"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={savingStockSlug === p.slug}
                                    onClick={() => void handleSaveQuickStock(p)}
                                    className="inline-flex items-center gap-1 rounded-full bg-ink text-cream px-4 py-1.5 text-xs font-semibold hover:bg-sage-dark disabled:opacity-50"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    {savingStockSlug === p.slug
                                      ? "Saving..."
                                      : "Save Stock"}
                                  </button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                                {p.variants.map((v) => {
                                  const val =
                                    stockDrafts[v.id] !== undefined
                                      ? stockDrafts[v.id]
                                      : v.stock;
                                  return (
                                    <div
                                      key={v.id}
                                      className="rounded-xl border border-sand p-2.5 space-y-1"
                                    >
                                      <p className="text-[11px] font-semibold text-ink truncate">
                                        {formatVariantLabel(v.size, v.sheetStyle)}
                                      </p>
                                      <p className="text-[10px] font-mono text-muted truncate">
                                        {v.sku}
                                      </p>
                                      <input
                                        type="number"
                                        min={0}
                                        value={val}
                                        onChange={(e) =>
                                          setStockDrafts((prev) => ({
                                            ...prev,
                                            [v.id]: Number(e.target.value),
                                          }))
                                        }
                                        className="w-full rounded-lg border border-sand px-2 py-1 text-xs font-semibold text-ink"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Product Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-sand shadow-soft w-full max-w-4xl my-8 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-sand bg-oat/50">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-ink">
                  {modalMode === "edit"
                    ? "Edit Product & Variants"
                    : "Add New Bedding Set"}
                </h3>
                <p className="text-xs text-muted">
                  Configure details, pricing tiers, and per-size stock levels.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-2 rounded-full hover:bg-sand/50 text-muted hover:text-ink"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Ceylon Fern Printed Cotton Set"
                    className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Subtitle *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                    }
                    placeholder='Twill Cotton (90" Length) • Tropical Botanical'
                    className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Collection *
                  </label>
                  <select
                    value={form.collectionSlug}
                    onChange={(e) => {
                      const slug = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        collectionSlug: slug,
                        fabricTier:
                          slug === "fully-cotton"
                            ? "fully-cotton"
                            : prev.fabricTier,
                      }));
                    }}
                    className="w-full rounded-xl border border-sand bg-white px-3.5 py-2 text-sm"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Fabric Tier *
                  </label>
                  <select
                    value={form.fabricTier}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        fabricTier: e.target.value as FabricTier,
                      }))
                    }
                    className="w-full rounded-xl border border-sand bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="twill-cotton">Twill Cotton</option>
                    <option value="fully-cotton">100% Fully Cotton</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Fabric Spec *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fabric}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fabric: e.target.value }))
                    }
                    className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Thread Count
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={1200}
                      value={form.threadCount}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          threadCount: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Weave
                    </label>
                    <input
                      type="text"
                      value={form.weave}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, weave: e.target.value }))
                      }
                      className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Colorway Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.colorName}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          colorName: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1">
                      Swatch
                    </label>
                    <input
                      type="color"
                      value={form.colorHex}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          colorHex: e.target.value,
                        }))
                      }
                      className="w-full h-10 rounded-xl border border-sand p-1 bg-white cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Badges (comma separated)
                  </label>
                  <input
                    type="text"
                    value={form.badgesText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        badgesText: e.target.value,
                      }))
                    }
                    placeholder="Rs. 100 Off, Bestseller, New Arrival"
                    className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-sand px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-muted">
                      Product Photos ({form.images.length})
                    </label>
                    <span className="text-[11px] text-muted">
                      JPG, PNG, WebP, GIF, AVIF • Max 8 MB each • First photo is
                      cover
                    </span>
                  </div>

                  {/* Drag & Drop Upload Zone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      if (e.dataTransfer.files?.length) {
                        void handleUploadFiles(e.dataTransfer.files);
                      }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition ${
                      dragActive
                        ? "border-sage bg-sage-light/60"
                        : "border-sand bg-oat/40 hover:border-sage/70 hover:bg-oat/70"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          void handleUploadFiles(e.target.files);
                        }
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-col items-center gap-1.5">
                      {uploadingImages ? (
                        <>
                          <Loader2 className="w-6 h-6 text-sage-dark animate-spin" />
                          <p className="text-xs font-semibold text-ink">
                            Uploading photos...
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="w-10 h-10 rounded-full bg-white border border-sand flex items-center justify-center text-sage-dark shadow-sm">
                            <Upload className="w-4 h-4" />
                          </div>
                          <p className="text-xs font-semibold text-ink">
                            Click to upload photos or drag &amp; drop here
                          </p>
                          <p className="text-[11px] text-muted">
                            You can select multiple photos at once
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Uploaded / Current Photo Thumbnails */}
                  {form.images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {form.images.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative rounded-2xl border border-sand bg-oat/40 overflow-hidden"
                        >
                          <div className="aspect-square bg-oat">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Product photo ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          {idx === 0 && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-ink/85 text-cream text-[10px] font-semibold">
                              Cover
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/95 text-ink hover:bg-rose-600 hover:text-white flex items-center justify-center shadow-sm transition"
                            title="Remove photo"
                            aria-label={`Remove photo ${idx + 1}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>

                          <div className="flex items-center justify-between px-2 py-1.5 bg-white border-t border-sand text-[11px]">
                            <span className="text-muted font-medium">
                              #{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveImage(idx, -1)}
                                className="p-1 rounded hover:bg-oat text-ink disabled:opacity-30"
                                title="Move left"
                                aria-label="Move photo left"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.images.length - 1}
                                onClick={() => handleMoveImage(idx, 1)}
                                className="p-1 rounded hover:bg-oat text-ink disabled:opacity-30"
                                title="Move right"
                                aria-label="Move photo right"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Optional Manual Image URL Input */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <ImagePlus className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={manualImageUrl}
                        onChange={(e) => setManualImageUrl(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddManualUrl();
                          }
                        }}
                        placeholder="Or paste an image URL (/images/... or https://...)"
                        className="w-full rounded-xl border border-sand pl-9 pr-3 py-2 text-xs font-mono text-ink"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddManualUrl}
                      className="rounded-xl border border-sand bg-oat px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink transition"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-6">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          featured: e.target.checked,
                        }))
                      }
                      className="rounded border-sand"
                    />
                    Featured on Storefront
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.bestseller}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          bestseller: e.target.checked,
                        }))
                      }
                      className="rounded border-sand"
                    />
                    Mark as Bestseller
                  </label>
                </div>
              </div>

              {/* Variants Section */}
              <div className="border-t border-sand pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm text-ink">
                      Sizes, Pricing &amp; Stock ({form.variants.length})
                    </h4>
                    <p className="text-[11px] text-muted">
                      Use Adaredi official pricing presets or customize each
                      variant below.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          fabricTier: "twill-cotton",
                          variants: buildOfficialPresetVariants(
                            prev.name,
                            "twill-cotton",
                            15
                          ),
                        }))
                      }
                      className="rounded-full bg-oat border border-sand px-3 py-1.5 text-[11px] font-semibold text-ink hover:border-ink"
                    >
                      Apply Twill Official Table
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          fabricTier: "fully-cotton",
                          variants: buildOfficialPresetVariants(
                            prev.name,
                            "fully-cotton",
                            15
                          ),
                        }))
                      }
                      className="rounded-full bg-oat border border-sand px-3 py-1.5 text-[11px] font-semibold text-ink hover:border-ink"
                    >
                      Apply 100% Cotton Table
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const allZero = form.variants.every(
                          (v) => Number(v.stock) <= 0
                        );
                        setForm((prev) => ({
                          ...prev,
                          variants: prev.variants.map((v) => ({
                            ...v,
                            stock: allZero ? 15 : 0,
                          })),
                        }));
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold border transition ${
                        form.variants.every((v) => Number(v.stock) <= 0)
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                          : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                      }`}
                    >
                      {form.variants.every((v) => Number(v.stock) <= 0) ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Restock All (15)
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          Mark Out of Stock
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={addBlankVariant}
                      className="inline-flex items-center gap-1 rounded-full bg-sage-light text-sage-dark px-3 py-1.5 text-[11px] font-semibold hover:bg-emerald-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Variant
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto border border-sand rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-oat border-b border-sand text-[11px] uppercase text-muted sticky top-0">
                      <tr>
                        <th className="py-2 px-2.5">Size</th>
                        <th className="py-2 px-2.5">Style</th>
                        <th className="py-2 px-2.5">SKU</th>
                        <th className="py-2 px-2.5">Price (LKR)</th>
                        <th className="py-2 px-2.5">Regular / Was</th>
                        <th className="py-2 px-2.5">Stock</th>
                        <th className="py-2 px-2.5" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand/60">
                      {form.variants.map((v, idx) => (
                        <tr key={v.id}>
                          <td className="py-2 px-2">
                            <select
                              value={v.size}
                              onChange={(e) =>
                                updateVariantField(idx, {
                                  size: e.target.value as BedSize,
                                })
                              }
                              className="rounded-lg border border-sand bg-white px-2 py-1 text-xs"
                            >
                              {BED_SIZES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={v.sheetStyle}
                              onChange={(e) =>
                                updateVariantField(idx, {
                                  sheetStyle: e.target.value as SheetStyle,
                                })
                              }
                              className="rounded-lg border border-sand bg-white px-2 py-1 text-xs"
                            >
                              {SHEET_STYLES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              required
                              value={v.sku}
                              onChange={(e) =>
                                updateVariantField(idx, { sku: e.target.value })
                              }
                              className="w-36 rounded-lg border border-sand px-2 py-1 font-mono text-xs"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              required
                              min={1}
                              value={v.price}
                              onChange={(e) =>
                                updateVariantField(idx, {
                                  price: Number(e.target.value),
                                })
                              }
                              className="w-24 rounded-lg border border-sand px-2 py-1 text-xs"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min={0}
                              value={v.compareAtPrice ?? ""}
                              onChange={(e) =>
                                updateVariantField(idx, {
                                  compareAtPrice: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                })
                              }
                              placeholder="None"
                              className="w-24 rounded-lg border border-sand px-2 py-1 text-xs"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              required
                              min={0}
                              value={v.stock}
                              onChange={(e) =>
                                updateVariantField(idx, {
                                  stock: Number(e.target.value),
                                })
                              }
                              className="w-20 rounded-lg border border-sand px-2 py-1 text-xs"
                            />
                          </td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              disabled={form.variants.length <= 1}
                              onClick={() => removeVariant(idx)}
                              className="p-1 text-muted hover:text-rose-600 disabled:opacity-30"
                              title="Remove variant"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-sand">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-full border border-sand px-5 py-2.5 text-xs font-semibold text-muted hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingImages}
                  className="rounded-full bg-ink text-cream px-7 py-2.5 text-xs font-semibold hover:bg-sage-dark transition disabled:opacity-50"
                >
                  {uploadingImages
                    ? "Uploading Photos..."
                    : submitting
                      ? "Saving..."
                      : modalMode === "edit"
                        ? "Save Changes"
                        : "Publish Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
