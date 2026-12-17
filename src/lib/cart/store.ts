"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartLine = {
  key: string;
  productId: string;
  slug: string;
  name: string;
  subtitle: string | null;
  image: string | null;
  color: string;           // universe primary colour for the line accent
  optionIds: string[];
  optionLabels: string[];  // human summary, e.g. "Large · 22 oz", "Oat milk"
  unitPrice: number;       // display price; refreshed from the server via quote_cart
  quantity: number;
  invalid?: string;        // set when the server rejects the line (sold out, option removed…)
};

type CartState = {
  lines: CartLine[];
  open: boolean;
  lastAddedKey: string | null;
  add: (line: Omit<CartLine, "key" | "quantity">, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  applyQuote: (quote: { key: string; ok: boolean; unitPrice?: number; error?: string }[]) => void;
};

export const lineKey = (productId: string, optionIds: string[]) => `${productId}:${[...optionIds].sort().join(",")}`;

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      open: false,
      lastAddedKey: null,
      add: (line, quantity = 1) =>
        set((s) => {
          const key = lineKey(line.productId, line.optionIds);
          const existing = s.lines.find((l) => l.key === key);
          const lines = existing
            ? s.lines.map((l) => (l.key === key ? { ...l, ...line, quantity: Math.min(50, l.quantity + quantity), invalid: undefined } : l))
            : [...s.lines, { ...line, key, quantity }];
          return { lines, open: true, lastAddedKey: key };
        }),
      setQuantity: (key, quantity) =>
        set((s) => ({
          lines: quantity <= 0 ? s.lines.filter((l) => l.key !== key) : s.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, quantity) } : l)),
        })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ open }),
      applyQuote: (quote) =>
        set((s) => ({
          lines: s.lines.map((l) => {
            const q = quote.find((x) => x.key === l.key);
            if (!q) return l;
            return q.ok ? { ...l, unitPrice: q.unitPrice ?? l.unitPrice, invalid: undefined } : { ...l, invalid: q.error ?? "Unavailable" };
          }),
        })),
    }),
    {
      name: "nectar-bag-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const cartSubtotal = (lines: CartLine[]) =>
  Math.round(lines.filter((l) => !l.invalid).reduce((s, l) => s + l.unitPrice * l.quantity, 0) * 100) / 100;
