"use server";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/admin/auth";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import type { ActionResult } from "@/components/admin/ActionForm";
import { uploadMedia } from "./media";

const slug = z.string().trim().regex(/^[a-z0-9-]+$/, "Slug: lowercase letters, numbers and dashes only").max(60);
const opt = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const dbMessage = (e: { code?: string; message: string }) =>
  e.code === "23505" ? "That slug is already in use." : e.code === "23503" ? "It is still used elsewhere. Hide it instead of deleting it." : e.message;

/* ---------- Categories ---------- */
const CategoryForm = z.object({
  id: z.uuid().optional(), name: z.string().trim().min(2).max(40), slug,
  description: z.string().trim().max(200).optional(), sort_order: z.coerce.number().int().min(0).max(9999), active: z.boolean(),
});

export async function saveCategory(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const parsed = CategoryForm.safeParse({
    id: opt(fd.get("id")), name: fd.get("name"), slug: fd.get("slug"), description: opt(fd.get("description")),
    sort_order: fd.get("sort_order") || 0, active: fd.get("active") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...row } = parsed.data;
  const { error } = id
    ? await db.from("categories").update({ ...row, description: row.description ?? null }).eq("id", id)
    : await db.from("categories").insert({ ...row, description: row.description ?? null });
  if (error) return { ok: false, message: dbMessage(error) };
  updateTag(CATALOG_TAG);
  return { ok: true, message: id ? "Category saved." : "Category added." };
}

export async function deleteCategory(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const id = z.uuid().parse(fd.get("id"));
  const { count } = await db.from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
  if (count) return { ok: false, message: `${count} product(s) still use this category. Move them first, or hide the category.` };
  const { error } = await db.from("categories").delete().eq("id", id);
  if (error) return { ok: false, message: dbMessage(error) };
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Category deleted." };
}

/* ---------- Option groups ---------- */
const GroupForm = z.object({
  id: z.uuid().optional(), name: z.string().trim().min(2).max(40), slug,
  description: z.string().trim().max(200).optional(), selection: z.enum(["single", "multiple"]),
  required: z.boolean(), max_select: z.coerce.number().int().min(1).max(20).nullable(),
  sort_order: z.coerce.number().int().min(0).max(9999), active: z.boolean(),
});

export async function saveGroup(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const parsed = GroupForm.safeParse({
    id: opt(fd.get("id")), name: fd.get("name"), slug: fd.get("slug"), description: opt(fd.get("description")),
    selection: fd.get("selection"), required: fd.get("required") === "on", max_select: opt(fd.get("max_select")) ?? null,
    sort_order: fd.get("sort_order") || 0, active: fd.get("active") === "on",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...g } = parsed.data;
  const row = { ...g, description: g.description ?? null, max_select: g.selection === "single" ? null : g.max_select };
  const { error } = id ? await db.from("option_groups").update(row).eq("id", id) : await db.from("option_groups").insert(row);
  if (error) return { ok: false, message: dbMessage(error) };
  updateTag(CATALOG_TAG);
  return { ok: true, message: id ? "Group saved." : "Group added. Tick it on each product that should offer it." };
}

/* ---------- Options ---------- */
const OptionForm = z.object({
  id: z.uuid().optional(), group_id: z.uuid(), name: z.string().trim().min(1).max(40), slug,
  price_delta: z.coerce.number().min(-100).max(100), is_default: z.boolean(), available: z.boolean(),
  layer_kind: z.enum(["", "topping", "cream", "particles", "size"]), scale: z.coerce.number().min(0.5).max(1.5).nullable(),
  layer_image: z.string().max(500).optional(), sort_order: z.coerce.number().int().min(0).max(9999),
});

export async function saveOption(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const parsed = OptionForm.safeParse({
    id: opt(fd.get("id")), group_id: fd.get("group_id"), name: fd.get("name"), slug: fd.get("slug"),
    price_delta: fd.get("price_delta") || 0, is_default: fd.get("is_default") === "on", available: fd.get("available") === "on",
    layer_kind: fd.get("layer_kind") ?? "", scale: opt(fd.get("scale")) ?? null, layer_image: opt(fd.get("layer_image")),
    sort_order: fd.get("sort_order") || 0,
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, scale, ...o } = parsed.data;
  let layer = o.layer_image ?? null;
  try { layer = (await uploadMedia(db, fd.get("layer_file") as File | null, "options", o.slug)) ?? layer; }
  catch (e) { return { ok: false, message: (e as Error).message }; }

  let meta: Record<string, unknown> = {};
  if (id) meta = ((await db.from("options").select("meta").eq("id", id).single()).data?.meta as Record<string, unknown>) ?? {};
  if (scale !== null) meta.scale = scale; else delete meta.scale;

  const row = { ...o, layer_image: layer, layer_kind: o.layer_kind || null, meta };
  // Single-choice groups keep exactly one default.
  if (o.is_default) {
    const { data: g } = await db.from("option_groups").select("selection").eq("id", o.group_id).single();
    if (g?.selection === "single") await db.from("options").update({ is_default: false }).eq("group_id", o.group_id).neq("id", id ?? "00000000-0000-0000-0000-000000000000");
  }
  const { error } = id ? await db.from("options").update(row).eq("id", id) : await db.from("options").insert(row);
  if (error) return { ok: false, message: dbMessage(error) };
  updateTag(CATALOG_TAG);
  return { ok: true, message: id ? "Option saved. New orders use the new price." : "Option added." };
}

export async function deleteOption(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const id = z.uuid().parse(fd.get("id"));
  const { error } = await db.from("options").delete().eq("id", id);
  if (error) return { ok: false, message: dbMessage(error) };
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Option deleted." };
}
