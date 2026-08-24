"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { priceCart, type CartLine, type PricedCart } from "./api";

const STORAGE_KEY = "waxelle_cart_v1";

interface CartContextValue {
  lines: CartLine[];
  priced: PricedCart | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
  count: number;
  addLine: (productId: string, qty?: number, variantId?: string) => void;
  removeLine: (productId: string, variantId?: string) => void;
  setQty: (productId: string, qty: number, variantId?: string) => void;
  clear: () => void;
  code: string | null;
  applyCode: (code: string) => void;
  removeCode: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function keyFor(productId: string, variantId?: string): string {
  return `${productId}::${variantId ?? ""}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [priced, setPriced] = useState<PricedCart | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { lines?: CartLine[]; code?: string | null };
        if (Array.isArray(parsed.lines)) setLines(parsed.lines);
        if (typeof parsed.code === "string") setCode(parsed.code);
      }
    } catch {
      // Private browsing / cleared storage — start with an empty cart.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, code }));
    } catch {
      // Storage full or blocked — cart still works for this tab session.
    }

    if (lines.length === 0) {
      setPriced(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    priceCart({ lines, code: code ?? undefined })
      .then((result) => {
        if (!cancelled) setPriced(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Couldn't price your cart.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lines, code, hydrated, retryTick]);

  const retry = useCallback(() => setRetryTick((n) => n + 1), []);

  const addLine = useCallback((productId: string, qty = 1, variantId?: string) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => keyFor(l.productId, l.variantId) === keyFor(productId, variantId));
      if (idx === -1) return [...prev, { productId, variantId, qty }];
      const next = [...prev];
      const current = next[idx];
      if (current) next[idx] = { ...current, qty: current.qty + qty };
      return next;
    });
  }, []);

  const removeLine = useCallback((productId: string, variantId?: string) => {
    setLines((prev) => prev.filter((l) => keyFor(l.productId, l.variantId) !== keyFor(productId, variantId)));
  }, []);

  const setQty = useCallback((productId: string, qty: number, variantId?: string) => {
    setLines((prev) => {
      if (qty <= 0) return prev.filter((l) => keyFor(l.productId, l.variantId) !== keyFor(productId, variantId));
      return prev.map((l) => (keyFor(l.productId, l.variantId) === keyFor(productId, variantId) ? { ...l, qty } : l));
    });
  }, []);

  const clear = useCallback(() => {
    setLines([]);
    setCode(null);
  }, []);

  const count = useMemo(() => lines.reduce((sum, l) => sum + l.qty, 0), [lines]);

  const value: CartContextValue = {
    lines,
    priced,
    loading,
    error,
    retry,
    count,
    addLine,
    removeLine,
    setQty,
    clear,
    code,
    applyCode: setCode,
    removeCode: () => setCode(null),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
