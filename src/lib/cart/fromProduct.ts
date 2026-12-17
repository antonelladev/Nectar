import type { Product } from "@/lib/catalog/types";
import type { CartLine } from "./store";
import { selectedOptions, unitPrice } from "@/lib/pricing";

/** Builds a cart line from a product and a selection map (groupId → optionIds). */
export function lineFromSelection(product: Product, sel: Record<string, string[]>): Omit<CartLine, "key" | "quantity"> {
  const opts = selectedOptions(product, sel);
  const defaults = new Set(product.groups.flatMap((g) => g.options.filter((o) => o.isDefault).map((o) => o.id)));
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    subtitle: product.subtitle,
    image: product.image,
    color: product.theme.colors.primary,
    optionIds: opts.map((o) => o.id),
    // keep the summary short: size always, other options only when they differ from the default
    optionLabels: opts.filter((o) => o.layerKind === "size" || !defaults.has(o.id)).map((o) => o.name),
    unitPrice: unitPrice(product, sel),
  };
}
