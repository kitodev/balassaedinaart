"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

/** The cart itself lives in Medusa; the browser only keeps the number of paintings for the header badge. */
type CartContextValue = { count: number; setCount: (count: number) => void };

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ initialCount, children }: { initialCount: number; children: React.ReactNode }) {
  const [count, setCount] = useState(initialCount);
  const value = useMemo(() => ({ count, setCount }), [count]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart can only be used inside a CartProvider");
  return context;
}

/** Brings the header badge in line with a cart the server just rendered (cart page, completed order). */
export function SyncCartCount({ count }: { count: number }) {
  const { setCount } = useCart();
  useEffect(() => setCount(count), [count, setCount]);
  return null;
}
