"use server";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/admin/auth";
import { CONTENT_TAG, SETTINGS_TAG } from "@/lib/catalog/queries";
import type { ActionResult } from "@/components/admin/ActionForm";
import { uploadMedia } from "./media";

const opt = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const time = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Times must look like 08:00");

/* ---------- Schedule ---------- */
export async function saveHours(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const rows = [];
  for (let d = 0; d < 7; d++) {
    const parsed = z.object({ weekday: z.number(), is_open: z.boolean(), opens_at: time, closes_at: time }).safeParse({
      weekday: d, is_open: fd.get(`open_${d}`) === "on", opens_at: fd.get(`opens_${d}`), closes_at: fd.get(`closes_${d}`),
    });
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
    if (parsed.data.closes_at <= parsed.data.opens_at) return { ok: false, message: "Closing time must be after opening time." };
    rows.push(parsed.data);
  }
  const { error } = await db.from("business_hours").upsert(rows);
  if (error) return { ok: false, message: error.message };
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Opening hours saved. Pickup times update immediately." };
}

export async function saveScheduleConfig(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const parsed = z.object({
    slot_minutes: z.coerce.number().int().min(5).max(120), lead_minutes: z.coerce.number().int().min(0).max(600),
    capacity_per_slot: z.coerce.number().int().min(1).max(200), days_ahead: z.coerce.number().int().min(0).max(30),
  }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { error } = await db.from("schedule_config").update(parsed.data).eq("id", true);
  if (error) return { ok: false, message: error.message };
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Pickup rules saved." };
}

export async function addBlockedSlot(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const parsed = z.object({ starts_at: z.iso.datetime({ offset: true }), ends_at: z.iso.datetime({ offset: true }), reason: z.string().max(120).optional() })
    .safeParse({ starts_at: fd.get("starts_at"), ends_at: fd.get("ends_at"), reason: opt(fd.get("reason")) });
  if (!parsed.success) return { ok: false, message: "Choose a valid start and end." };
  if (parsed.data.ends_at <= parsed.data.starts_at) return { ok: false, message: "The end must be after the start." };
  const { error } = await db.from("blocked_slots").insert({ ...parsed.data, reason: parsed.data.reason ?? null });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Time blocked. Customers can no longer pick it." };
}

export async function removeBlockedSlot(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const { error } = await db.from("blocked_slots").delete().eq("id", z.uuid().parse(fd.get("id")));
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Block removed." };
}

/* ---------- Content blocks ---------- */
export async function saveContentBlock(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const key = z.string().regex(/^[a-z0-9_.-]+$/).parse(fd.get("key"));
  const { data: current } = await db.from("content_blocks").select("data").eq("key", key).single();
  if (!current) return { ok: false, message: "Unknown content block." };
  const data: Record<string, unknown> = { ...(current.data as Record<string, unknown>) };
  for (const [name, value] of fd.entries()) {
    if (typeof value !== "string") continue;
    if (name.startsWith("f.")) data[name.slice(2)] = value.trim();
    if (name.startsWith("j.")) {
      try { data[name.slice(2)] = JSON.parse(value); }
      catch { return { ok: false, message: `“${name.slice(2)}” is not valid JSON. Check commas and quotes.` }; }
    }
  }
  const { error } = await db.from("content_blocks").update({ data }).eq("key", key);
  if (error) return { ok: false, message: error.message };
  updateTag(CONTENT_TAG);
  return { ok: true, message: "Saved. The website is updated." };
}

/* ---------- Promotions ---------- */
const PromoForm = z.object({
  id: z.uuid().optional(), title: z.string().trim().min(2).max(80), body: z.string().trim().max(300).optional(),
  cta_label: z.string().trim().max(30).optional(), cta_href: z.string().trim().regex(/^\/[^\s]*$/, "Links must be site paths like /menu").optional(),
  starts_at: z.string().optional(), ends_at: z.string().optional(), image_path: z.string().max(500).optional(),
  active: z.boolean(), sort_order: z.coerce.number().int().min(0).max(9999),
});

export async function savePromotion(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const parsed = PromoForm.safeParse({
    id: opt(fd.get("id")), title: fd.get("title"), body: opt(fd.get("body")), cta_label: opt(fd.get("cta_label")), cta_href: opt(fd.get("cta_href")),
    starts_at: opt(fd.get("starts_at")), ends_at: opt(fd.get("ends_at")), image_path: opt(fd.get("image_path")),
    active: fd.get("active") === "on", sort_order: fd.get("sort_order") || 0,
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...p } = parsed.data;
  let image = p.image_path ?? null;
  try { image = (await uploadMedia(db, fd.get("image_file") as File | null, "promotions", p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"))) ?? image; }
  catch (e) { return { ok: false, message: (e as Error).message }; }
  const row = {
    title: p.title, body: p.body ?? null, cta_label: p.cta_label ?? null, cta_href: p.cta_href ?? null, image_path: image,
    starts_at: p.starts_at ? new Date(p.starts_at).toISOString() : null, ends_at: p.ends_at ? new Date(p.ends_at).toISOString() : null,
    active: p.active, sort_order: p.sort_order,
  };
  const { error } = id ? await db.from("promotions").update(row).eq("id", id) : await db.from("promotions").insert(row);
  if (error) return { ok: false, message: error.message };
  updateTag(CONTENT_TAG);
  return { ok: true, message: id ? "Promotion saved." : "Promotion added." };
}

export async function deletePromotion(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("manager");
  const { error } = await db.from("promotions").delete().eq("id", z.uuid().parse(fd.get("id")));
  if (error) return { ok: false, message: error.message };
  updateTag(CONTENT_TAG);
  return { ok: true, message: "Promotion deleted." };
}

/* ---------- Store settings (owner) ---------- */
const SettingsForm = z.object({
  brand_name: z.string().trim().min(1).max(40), tagline: z.string().trim().max(120),
  currency: z.string().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code like USD or BOB"),
  locale: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/, "Locale must look like en-US or es-BO"),
  timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }, "Unknown time zone"),
  pickup_enabled: z.boolean(), delivery_enabled: z.boolean(), ordering_open: z.boolean(),
  delivery_fee: z.coerce.number().min(0).max(1000), delivery_min_order: z.coerce.number().min(0).max(10000),
  delivery_notes: z.string().max(300).optional(),
  phone: z.string().max(40).optional(), email: z.string().max(120).optional(), address: z.string().max(200).optional(), hours_note: z.string().max(120).optional(), orders_email: z.email("Order alerts email is not valid.").max(120).optional(), facebook: z.string().max(200).optional(),
  instagram: z.string().max(200).optional(), tiktok: z.string().max(200).optional(),
});

export async function saveSettings(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("owner");
  const parsed = SettingsForm.safeParse({
    brand_name: fd.get("brand_name"), tagline: fd.get("tagline") ?? "", currency: fd.get("currency"), locale: fd.get("locale"), timezone: fd.get("timezone"),
    pickup_enabled: fd.get("pickup_enabled") === "on", delivery_enabled: fd.get("delivery_enabled") === "on", ordering_open: fd.get("ordering_open") === "on",
    delivery_fee: fd.get("delivery_fee") || 0, delivery_min_order: fd.get("delivery_min_order") || 0, delivery_notes: opt(fd.get("delivery_notes")),
    phone: opt(fd.get("phone")), email: opt(fd.get("email")), address: opt(fd.get("address")), hours_note: opt(fd.get("hours_note")), orders_email: opt(fd.get("orders_email")), facebook: opt(fd.get("facebook")), instagram: opt(fd.get("instagram")), tiktok: opt(fd.get("tiktok")),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const s = parsed.data;
  if (!s.pickup_enabled && !s.delivery_enabled) return { ok: false, message: "Keep pickup or delivery switched on, or close ordering instead." };
  const { error } = await db.from("store_settings").update({
    brand_name: s.brand_name, tagline: s.tagline, currency: s.currency, locale: s.locale, timezone: s.timezone,
    pickup_enabled: s.pickup_enabled, delivery_enabled: s.delivery_enabled, ordering_open: s.ordering_open,
    delivery_fee: s.delivery_fee, delivery_min_order: s.delivery_min_order, delivery_notes: s.delivery_notes ?? null,
    contact: { phone: s.phone ?? null, email: s.email ?? null, address: s.address ?? null, hours_note: s.hours_note ?? null, orders_email: s.orders_email ?? null },
    social: { instagram: s.instagram ?? null, tiktok: s.tiktok ?? null, facebook: s.facebook ?? null },
  }).eq("id", true);
  if (error) return { ok: false, message: error.message };
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Settings saved." };
}

const PaymentForm = z.object({
  id: z.uuid().optional(), name: z.string().trim().min(2).max(40), slug: z.string().regex(/^[a-z0-9-]+$/).max(40),
  instructions: z.string().max(300).optional(), active: z.boolean(), sort_order: z.coerce.number().int().min(0).max(999),
  kind: z.enum(["in_person", "bank_qr"]),
  qr_expires_on: z.iso.date().nullable(),
});

export async function savePaymentMethod(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const { db } = await requireRole("owner");
  const parsed = PaymentForm.safeParse({
    id: opt(fd.get("id")), name: fd.get("name"), slug: fd.get("slug"), instructions: opt(fd.get("instructions")),
    active: fd.get("active") === "on", sort_order: fd.get("sort_order") || 0,
    kind: opt(fd.get("kind")) ?? "in_person", qr_expires_on: opt(fd.get("qr_expires_on")) ?? null,
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...row } = parsed.data;
  const values: Record<string, unknown> = { ...row, instructions: row.instructions ?? null };
  try {
    const qr = await uploadMedia(db, fd.get("qr_file") as File | null, "payments", `qr-${row.slug}`);
    if (qr) values.qr_image_url = qr;
  } catch (e) { return { ok: false, message: (e as Error).message }; }
  if (row.kind === "bank_qr" && !values.qr_image_url) {
    const { data: existing } = id ? await db.from("payment_methods").select("qr_image_url").eq("id", id).single() : { data: null };
    if (!existing?.qr_image_url) return { ok: false, message: "Upload your bank QR image for a QR payment method." };
  }
  const { error } = id ? await db.from("payment_methods").update(values).eq("id", id) : await db.from("payment_methods").insert(values);
  if (error) return { ok: false, message: error.code === "23505" ? "That slug is already in use." : error.message };
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Payment method saved." };
}
