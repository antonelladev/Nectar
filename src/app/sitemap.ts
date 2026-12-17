import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog/queries";
import { SITE_URL } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalog();
  const pages = ["", "/menu", "/story"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 }));
  return [...pages, ...products.map((p) => ({ url: `${SITE_URL}/drinks/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 }))];
}
