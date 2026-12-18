import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "@/lib/supabase/public";
import { normalizeTheme } from "./theme";
import type { Category, Option, OptionGroup, PaymentMethod, Product, Promotion, StoreSettings } from "./types";

export const CATALOG_TAG = "catalog";
export const CONTENT_TAG = "content";
export const SETTINGS_TAG = "settings";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function mapOption(o: Row): Option {
  return {
    id: o.id, slug: o.slug, name: o.name, priceDelta: Number(o.price_delta), isDefault: o.is_default,
    available: o.available, layerImage: o.layer_image, layerKind: o.layer_kind, meta: o.meta ?? {},
  };
}

function mapProduct(p: Row, groups: Row[], links: Row[], excluded: Row[], extraCats: Row[], categories: Row[]): Product {
  const excludedIds = new Set(excluded.filter((x) => x.product_id === p.id).map((x) => x.option_id));
  const productGroups: OptionGroup[] = links
    .filter((l) => l.product_id === p.id)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((l) => groups.find((g) => g.id === l.group_id))
    .filter((g): g is Row => Boolean(g && g.active))
    .map((g) => ({
      id: g.id, slug: g.slug, name: g.name, description: g.description, selection: g.selection,
      required: g.required, maxSelect: g.max_select,
      options: (g.options as Row[])
        .filter((o) => !excludedIds.has(o.id))
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(mapOption),
    }))
    .filter((g) => g.options.length > 0);
  const catSlug = (id: string) => categories.find((c) => c.id === id)?.slug;
  const categorySlugs = [
    catSlug(p.category_id),
    ...extraCats.filter((e) => e.product_id === p.id).map((e) => catSlug(e.category_id)),
  ].filter((s): s is string => Boolean(s));
  return {
    id: p.id, slug: p.slug, name: p.name, subtitle: p.subtitle, headline: p.headline, description: p.description,
    longDescription: p.long_description, categoryId: p.category_id, categorySlugs, basePrice: Number(p.base_price),
    image: p.image_path, theme: normalizeTheme(p.theme, p.name), ingredients: p.ingredients ?? [], tags: p.tags ?? [],
    isFeatured: p.is_featured, isCustomizable: p.is_customizable, available: p.available, sortOrder: p.sort_order,
    calories: p.calories, groups: p.is_customizable ? productGroups : [],
  };
}

export async function getCatalog(): Promise<{ products: Product[]; categories: Category[] }> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const db = publicClient();
  const [products, categories, groups, links, excluded, extraCats] = await Promise.all([
    db.from("products").select("*").eq("archived", false).order("sort_order"),
    db.from("categories").select("*").eq("active", true).order("sort_order"),
    db.from("option_groups").select("*, options(*)").order("sort_order"),
    db.from("product_option_groups").select("*"),
    db.from("product_excluded_options").select("*"),
    db.from("product_extra_categories").select("*"),
  ]);
  for (const r of [products, categories, groups, links, excluded, extraCats]) if (r.error) throw r.error;
  const cats = categories.data!;
  return {
    categories: cats.map((c) => ({ id: c.id, slug: c.slug, name: c.name, description: c.description, sortOrder: c.sort_order })),
    products: products.data!.map((p) => mapProduct(p, groups.data!, links.data!, excluded.data!, extraCats.data!, cats)),
  };
}

/** Products shown as immersive universes in the hero: featured and with real photography. */
export async function getUniverses(): Promise<Product[]> {
  const { products } = await getCatalog();
  return products.filter((p) => p.isFeatured && p.image);
}

export async function getProduct(slug: string): Promise<Product | null> {
  const { products } = await getCatalog();
  return products.find((p) => p.slug === slug) ?? null;
}

export async function getSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const { data, error } = await publicClient().from("store_settings").select("*").single();
  if (error) throw error;
  return {
    brandName: data.brand_name, tagline: data.tagline, currency: data.currency, locale: data.locale, timezone: data.timezone,
    contact: data.contact ?? {}, social: data.social ?? {}, pickupEnabled: data.pickup_enabled,
    deliveryEnabled: data.delivery_enabled, deliveryFee: Number(data.delivery_fee),
    deliveryMinOrder: Number(data.delivery_min_order), deliveryNotes: data.delivery_notes, orderingOpen: data.ordering_open,
  };
}

export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const { data, error } = await publicClient().from("payment_methods").select("id,slug,name,instructions,kind,qr_expires_on").eq("active", true).order("sort_order");
  if (error) throw error;
  return data;
}

export async function getContent<T = Record<string, any>>(key: string): Promise<T> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const all = await getAllContent();
  return (all[key] ?? {}) as T;
}

async function getAllContent(): Promise<Record<string, unknown>> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  const { data, error } = await publicClient().from("content_blocks").select("key,data");
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [r.key, r.data]));
}

export async function getPromotions(): Promise<Promotion[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("minutes");
  const { data, error } = await publicClient().from("promotions").select("*").order("sort_order");
  if (error) throw error;
  return data.map((p) => ({ id: p.id, title: p.title, body: p.body, ctaLabel: p.cta_label, ctaHref: p.cta_href, image: p.image_path }));
}

export async function getScheduleConfig(): Promise<{ slotMinutes: number; leadMinutes: number; capacityPerSlot: number; daysAhead: number }> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const { data, error } = await publicClient().from("schedule_config").select("*").single();
  if (error) throw error;
  return { slotMinutes: data.slot_minutes, leadMinutes: data.lead_minutes, capacityPerSlot: data.capacity_per_slot, daysAhead: data.days_ahead };
}
