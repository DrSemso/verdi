"use client";

import { track } from "@/lib/pixel";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartLine = {
  /** slug + veličina */
  key: string;
  slug: string;
  size: string;
  name: string;
  price: number;
  regularPrice: number | null;
  image: string;
  qty: number;
  /** Najviše komada (zalihe); bez vrednosti = 20. */
  max?: number | null;
};

type CartCtx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  open: boolean;
  ready: boolean;
  setOpen: (v: boolean) => void;
  add: (line: Omit<CartLine, "qty">, qty?: number, openDrawer?: boolean) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const cap = (l: { max?: number | null }) => Math.max(1, Math.min(20, l.max ?? 20));

const Ctx = createContext<CartCtx | null>(null);
const KEY = "verdi-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLines((JSON.parse(raw) as CartLine[]).filter((l) => l.key && l.size));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, ready]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const add = useCallback<CartCtx["add"]>((line, qty = 1, openDrawer = true) => {
    setLines((ls) => {
      const ex = ls.find((l) => l.key === line.key);
      if (ex) return ls.map((l) => (l.key === line.key ? { ...l, ...line, qty: Math.min(l.qty + qty, cap(line)) } : l));
      return [...ls, { ...line, qty: Math.min(qty, cap(line)) }];
    });
    track("AddToCart", { content_ids: [line.slug], content_name: line.name, value: line.price * qty, contents: [{ id: line.slug, quantity: qty, item_price: line.price }] });
    if (openDrawer) setOpen(true);
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty: Math.min(qty, cap(l)) } : l))));
  }, []);

  const remove = useCallback((key: string) => setLines((ls) => ls.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal: lines.reduce((s, l) => s + l.qty * l.price, 0),
      open,
      ready,
      setOpen,
      add,
      setQty,
      remove,
      clear,
    }),
    [lines, open, ready, add, setQty, remove, clear]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
