"use server";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/admin/auth";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import type { ActionResult } from "@/components/admin/ActionForm";
import { uploadMedia } from "./media";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colours must be hex, e.g. #294D32");
const Particle = z.object({ src: z.string().min(1), layer: z.enum(["back", "mid", "front"]), count: z.coerce.number().int().min(1).max(8), scale: z.tuple([z.coerce.number(), z.coerce.number()]), spin: z.coerce.number().optional() });

const ProductForm = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Slug: lowercase letters, numbers and dashes only").max(60),
  subtitle: z.string().trim().max(80).optional(),
  headline: z.string().trim().max(80).optional(),
  description: z.string().trim().min(10, "Add a short description").max(300),
  long_description: z.string().trim().max(1200).optional(),
  category_id: z.uuid().nullable(),
  base_price: z.coerce.number().min(0).max(1000),
  calories: z.coerce.number().int().min(0).max(3000).nullable(),
  sort_order: z.coerce.number().int().min(0).max(9999),
  ingredients: z.string().max(400),
  tags: z.string().max(200),
  available: z.boolean(), is_featured: z.boolean(), is_customizable: z.boolean(),
  word: z.string().trim().min(2).max(14),
  primary: hex, secondary: hex, accent: hex, text: hex, surface: hex,
  background: z.string().max(400).optional(),
  float: z.coerce.number().min(0).max(40), tilt: z.coerce.number().min(0).max(15),
  enter: z.enum(["rise", "swirl", "burst"]),
  particles: z.string(),
  image_path: z.string().max(500).optional(),
});

const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
const opt = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

export async function saveProduct(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const parsed = ProductForm.safeParse({
    id: opt(fd.get("id")), name: fd.get("name"), slug: fd.get("slug"), subtitle: opt(fd.get("subtitle")), headline: opt(fd.get("headline")),
    description: fd.get("description"), long_description: opt(fd.get("long_description")), category_id: opt(fd.get("category_id")) ?? null,
    base_price: fd.get("base_price"), calories: opt(fd.get("calories")) ?? null, sort_order: fd.get("sort_order") || 0,
    ingredients: fd.get("ingredients") ?? "", tags: fd.get("tags") ?? "",
    available: fd.get("available") === "on", is_featured: fd.get("is_featured") === "on", is_customizable: fd.get("is_customizable") === "on",
    word: fd.get("word"), primary: fd.get("primary"), secondary: fd.get("secondary"), accent: fd.get("accent"), text: fd.get("text"), surface: fd.get("surface"),
    background: opt(fd.get("background")), float: fd.get("float"), tilt: fd.get("tilt"), enter: fd.get("enter"),
    particles: fd.get("particles") ?? "[]", image_path: opt(fd.get("image_path")),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const p = parsed.data;
  let particles;
  try { particles = z.array(Particle).max(12).parse(JSON.parse(p.particles)); } catch { return { ok: false, message: "Particle settings are invalid." }; }

  let image = p.image_path ?? null;
  let background = p.background ?? null;
  try {
    image = (await uploadMedia(db, fd.get("image_file") as File | null, "products", p.slug)) ?? image;
    background = (await uploadMedia(db, fd.get("background_file") as File | null, "backgrounds", p.slug)) ?? background;
  } catch (e) { return { ok: false, message: (e as Error).message }; }

  const row = {
    name: p.name, slug: p.slug, subtitle: p.subtitle ?? null, headline: p.headline ?? null, description: p.description,
    long_description: p.long_description ?? null, category_id: p.category_id, base_price: p.base_price, calories: p.calories,
    sort_order: p.sort_order, ingredients: list(p.ingredients), tags: list(p.tags), available: p.available,
    is_featured: p.is_featured, is_customizable: p.is_customizable, image_path: image,
    theme: {
      word: p.word.toUpperCase(),
      colors: { primary: p.primary, secondary: p.secondary, accent: p.accent, text: p.text, surface: p.surface },
      ...(background ? { background } : {}),
      particles,
      motion: { float: p.float, tilt: p.tilt, enter: p.enter },
    },
  };
  const res = p.id
    ? await db.from("products").update(row).eq("id", p.id).select("id").single()
    : await db.from("products").insert(row).select("id").single();
  if (res.error) return { ok: false, message: res.error.code === "23505" ? "That slug is already used by another product." : `Could not save: ${res.error.message}` };
  const productId = res.data.id as string;

  // Option groups, exclusions and extra categories are replaced wholesale.
  const groups = fd.getAll("groups").map(String);
  const offered = new Set(fd.getAll("offered_option").map(String));
  const excluded = fd.getAll("all_options").map(String).filter((o) => !offered.has(o));
  const extraCats = fd.getAll("extra_categories").map(String);
  const steps = [
    await db.from("product_option_groups").delete().eq("product_id", productId),
    groups.length ? await db.from("product_option_groups").insert(groups.map((g, i) => ({ product_id: productId, group_id: g, sort_order: i }))) : null,
    await db.from("product_excluded_options").delete().eq("product_id", productId),
    excluded.length ? await db.from("product_excluded_options").insert(excluded.map((o) => ({ product_id: productId, option_id: o }))) : null,
    await db.from("product_extra_categories").delete().eq("product_id", productId),
    extraCats.length ? await db.from("product_extra_categories").insert(extraCats.map((c) => ({ product_id: productId, category_id: c }))) : null,
  ];
  const failed = steps.find((s) => s?.error);
  if (failed?.error) return { ok: false, message: `Saved, but options could not be updated: ${failed.error.message}` };

  updateTag(CATALOG_TAG);
  if (!p.id) redirect(`/admin/products/${productId}?created=1`);
  return { ok: true, message: "Saved. The website is updated." };
}

export async function setArchived(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const id = z.uuid().parse(fd.get("id"));
  const archived = fd.get("archived") === "true";
  const { error } = await db.from("products").update({ archived }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  updateTag(CATALOG_TAG);
  return { ok: true, message: archived ? "Archived: hidden from the website." : "Restored to the website." };
}

export async function quickUpdateProduct(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const id = z.uuid().parse(fd.get("id"));
  const patch: Record<string, unknown> = {};
  if (fd.has("available")) patch.available = fd.get("available") === "true";
  if (fd.has("move")) {
    const { data: rows } = await db.from("products").select("id, sort_order").eq("archived", false).order("sort_order");
    const idx = rows?.findIndex((r) => r.id === id) ?? -1;
    const swap = rows?.[idx + (fd.get("move") === "up" ? -1 : 1)];
    if (rows && idx >= 0 && swap) {
      await db.from("products").update({ sort_order: swap.sort_order }).eq("id", id);
      await db.from("products").update({ sort_order: rows[idx].sort_order === swap.sort_order ? rows[idx].sort_order + 1 : rows[idx].sort_order }).eq("id", swap.id);
    }
  }
  if (Object.keys(patch).length) {
    const { error } = await db.from("products").update(patch).eq("id", id);
    if (error) return { ok: false, message: error.message };
  }
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Updated." };
}
