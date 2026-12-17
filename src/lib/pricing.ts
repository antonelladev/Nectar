import type { Option, Product } from "@/lib/catalog/types";

/** Default selection per group (the server applies the same defaults for required groups). */
export function defaultSelection(product: Product): Record<string, string[]> {
  const sel: Record<string, string[]> = {};
  for (const g of product.groups) {
    const def = g.options.find((o) => o.isDefault && o.available) ?? (g.required ? g.options.find((o) => o.available) : undefined);
    sel[g.id] = def ? [def.id] : [];
  }
  return sel;
}

export function selectedOptions(product: Product, sel: Record<string, string[]>): Option[] {
  return product.groups.flatMap((g) => g.options.filter((o) => sel[g.id]?.includes(o.id)));
}

/** Display price only. The database recomputes every price in place_order(). */
export function unitPrice(product: Product, sel: Record<string, string[]>): number {
  return round(product.basePrice + selectedOptions(product, sel).reduce((s, o) => s + o.priceDelta, 0));
}

export const round = (n: number) => Math.round(n * 100) / 100;

export function formatMoney(n: number, currency = "USD", locale = "en-US") {
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 2 }).format(n);
}
