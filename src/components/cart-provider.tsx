"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Product } from "@/lib/catalogue";
import {
  addItem,
  cartTotalCents,
  removeItem,
  sanitizeCart,
  setQty,
  type CartLine,
} from "@/lib/cart";

const STORAGE_KEY = "kematch.cart";

interface CartContextValue {
  lines: CartLine[];
  totalCents: number;
  add: (product: Product) => void;
  update: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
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

  const add = useCallback((product: Product) => setLines((prev) => addItem(prev, product)), []);
  const update = useCallback(
    (productId: string, qty: number) => setLines((prev) => setQty(prev, productId, qty)),
    [],
  );
  const remove = useCallback(
    (productId: string) => setLines((prev) => removeItem(prev, productId)),
    [],
  );
  const clear = useCallback(() => setLines([]), []);

  return (
    <CartContext.Provider
      value={{ lines, totalCents: cartTotalCents(lines), add, update, remove, clear }}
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
