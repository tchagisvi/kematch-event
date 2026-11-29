"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Product } from "@/lib/catalogue";
import {
  addBox,
  addItem,
  cartTotalCents,
  removeItem,
  sanitizeCart,
  setQty,
  type BoxLine,
  type CartLine,
} from "@/lib/cart";

const STORAGE_KEY = "kematch.cart";

interface CartContextValue {
  lines: CartLine[];
  totalCents: number;
  loaded: boolean;
  add: (product: Product, variantId?: string, qty?: number) => void;
  addBox: (box: Omit<BoxLine, "kind" | "qty">) => void;
  update: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from localStorage once
      setLines(sanitizeCart(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]")));
    } catch {
      setLines([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, loaded]);

  const add = useCallback(
    (product: Product, variantId?: string, qty?: number) =>
      setLines((prev) => addItem(prev, product, variantId, qty)),
    [],
  );
  const addBoxLine = useCallback(
    (box: Omit<BoxLine, "kind" | "qty">) => setLines((prev) => addBox(prev, box)),
    [],
  );
  const update = useCallback((key: string, qty: number) => setLines((prev) => setQty(prev, key, qty)), []);
  const remove = useCallback((key: string) => setLines((prev) => removeItem(prev, key)), []);
  const clear = useCallback(() => setLines([]), []);

  return (
    <CartContext.Provider
      value={{ lines, totalCents: cartTotalCents(lines), loaded, add, addBox: addBoxLine, update, remove, clear }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
