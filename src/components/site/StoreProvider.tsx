"use client";
import { createContext, useContext } from "react";
import { formatMoney } from "@/lib/pricing";

type Store = { currency: string; locale: string; brandName: string };
const Ctx = createContext<Store>({ currency: "USD", locale: "en-US", brandName: "NECTAR" });

export function StoreProvider({ value, children }: { value: Store; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx);
export function useMoney() {
  const { currency, locale } = useStore();
  return (n: number) => formatMoney(n, currency, locale);
}
