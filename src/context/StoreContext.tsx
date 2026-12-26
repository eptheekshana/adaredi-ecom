"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  EXTRA_PILLOWCASE_SLUG,
  getCartLineKey,
  MAX_EXTRA_PILLOWCASES_PER_DESIGN,
} from "@/lib/commerce";
import type { BedSize, PublicUser, SheetStyle } from "@/server/types";

export interface CartLineItem {
  productId: string;
  productSlug: string;
  productName: string;
  image: string;
  variantId: string;
  size: BedSize;
  sheetStyle?: SheetStyle;
  sku: string;
  unitPrice: number;
  regularUnitPrice?: number;
  maxStock: number;
  quantity: number;
  designProductId?: string;
  designProductSlug?: string;
  designProductName?: string;
  isExtraPillowcase?: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  items: CartLineItem[];
  itemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  addItem: (item: Omit<CartLineItem, "quantity">, quantity?: number) => void;
  updateQuantity: (lineKeyOrVariantId: string, quantity: number) => void;
  removeItem: (lineKeyOrVariantId: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  user: PublicUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  showToast: (message: string, type?: ToastMessage["type"]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = "adaredi_cart_v1";
const WISHLIST_STORAGE_KEY = "adaredi_wishlist_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLineItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastMessage["type"] = "success") => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: PublicUser | null };
        setUser(data.user);
      }
    } catch {
      // ignore network error during initial hydration
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        setItems(JSON.parse(savedCart) as CartLineItem[]);
      }
      const savedWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWish) {
        setWishlistIds(JSON.parse(savedWish) as string[]);
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds, hydrated]);

  const addItem = useCallback(
    (newItem: Omit<CartLineItem, "quantity">, quantity = 1) => {
      const isExtra =
        Boolean(newItem.isExtraPillowcase) ||
        newItem.productSlug === EXTRA_PILLOWCASE_SLUG;
      const effectiveMax = isExtra
        ? Math.min(newItem.maxStock, MAX_EXTRA_PILLOWCASES_PER_DESIGN)
        : newItem.maxStock;
      const targetKey = getCartLineKey(newItem);
      let cappedAtMax = false;

      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (i) => getCartLineKey(i) === targetKey
        );
        if (existingIndex > -1) {
          const updated = [...prev];
          const requestedTotal = updated[existingIndex].quantity + quantity;
          if (isExtra && requestedTotal > MAX_EXTRA_PILLOWCASES_PER_DESIGN) {
            cappedAtMax = true;
          }
          const nextQty = Math.min(effectiveMax, requestedTotal);
          updated[existingIndex] = {
            ...updated[existingIndex],
            maxStock: effectiveMax,
            quantity: nextQty,
          };
          return updated;
        }
        if (isExtra && quantity > MAX_EXTRA_PILLOWCASES_PER_DESIGN) {
          cappedAtMax = true;
        }
        return [
          ...prev,
          {
            ...newItem,
            isExtraPillowcase: isExtra,
            maxStock: effectiveMax,
            quantity: Math.min(effectiveMax, Math.max(1, quantity)),
          },
        ];
      });
      setIsCartOpen(true);
      if (cappedAtMax) {
        showToast(
          `Maximum ${MAX_EXTRA_PILLOWCASES_PER_DESIGN} extra pillow cases per design online. Contact us on WhatsApp for more!`,
          "info"
        );
        return;
      }
      const label =
        newItem.sheetStyle && newItem.sheetStyle !== "Each"
          ? `${newItem.size} • ${newItem.sheetStyle}`
          : newItem.size;
      showToast(`Added ${newItem.productName} (${label}) to your bag`);
    },
    [showToast]
  );

  const updateQuantity = useCallback(
    (lineKeyOrVariantId: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) =>
          prev.filter(
            (i) =>
              getCartLineKey(i) !== lineKeyOrVariantId &&
              i.variantId !== lineKeyOrVariantId
          )
        );
        return;
      }
      setItems((prev) =>
        prev.map((i) => {
          const matches =
            getCartLineKey(i) === lineKeyOrVariantId ||
            (!i.designProductId && i.variantId === lineKeyOrVariantId);
          if (!matches) return i;
          const isExtra =
            Boolean(i.isExtraPillowcase) ||
            i.productSlug === EXTRA_PILLOWCASE_SLUG;
          const cap = isExtra
            ? Math.min(i.maxStock, MAX_EXTRA_PILLOWCASES_PER_DESIGN)
            : i.maxStock;
          return { ...i, maxStock: cap, quantity: Math.min(cap, quantity) };
        })
      );
    },
    []
  );

  const removeItem = useCallback((lineKeyOrVariantId: string) => {
    setItems((prev) =>
      prev.filter(
        (i) =>
          getCartLineKey(i) !== lineKeyOrVariantId &&
          !(!i.designProductId && i.variantId === lineKeyOrVariantId)
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast(
            productName
              ? `Removed ${productName} from saved items`
              : "Removed from saved items",
            "info"
          );
          return prev.filter((id) => id !== productId);
        }
        showToast(
          productName
            ? `Saved ${productName} to your wishlist`
            : "Saved to your wishlist"
        );
        return [...prev, productId];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast("Signed out of your Adaredi account", "info");
  }, [showToast]);

  const itemCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [items]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      isCartOpen,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      isSearchOpen,
      openSearch: () => setIsSearchOpen(true),
      closeSearch: () => setIsSearchOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      user,
      authLoading,
      refreshUser,
      logout,
      showToast,
    }),
    [
      items,
      itemCount,
      subtotal,
      isCartOpen,
      isSearchOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      user,
      authLoading,
      refreshUser,
      logout,
      showToast,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {/* Toast viewport */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium shadow-lg border backdrop-blur transition-all ${
              toast.type === "error"
                ? "bg-rose-950/95 text-rose-50 border-rose-800"
                : toast.type === "info"
                  ? "bg-ink/95 text-cream border-ink"
                  : "bg-sage-dark/95 text-cream border-sage"
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside <StoreProvider>");
  }
  return ctx;
}
