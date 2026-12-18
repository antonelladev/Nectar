"use server";
import { z } from "zod";
import { publicClient } from "@/lib/supabase/public";
import { serverClient } from "@/lib/supabase/server";
import { humanizeDbError } from "@/lib/errors";
import { notifyNewOrder, notifyOrderReceived, notifyPaymentReported } from "@/lib/email/notify";
import { boMobileHint, normalizeBoMobile } from "@/lib/phone";
import { getT } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/messages";

const DateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Live slot availability (capacity, blocked times and lead time are all enforced in the database). */
export async function getSlots(day: string): Promise<{ slot: string; remaining: number }[]> {
  const d = DateStr.parse(day);
  const { data, error } = await publicClient().rpc("available_slots", { p_day: d });
  if (error) throw new Error("Could not load pickup times");
  return data as { slot: string; remaining: number }[];
}

const OrderInput = z.object({
  name: z.string().trim().min(2, "err.name").max(80),
  // Normalised to +591XXXXXXXX; anything that is not a Bolivian mobile number is rejected.
  phone: z.string().trim().max(24).transform((v, ctx) => normalizeBoMobile(v) ?? (ctx.addIssue({ code: "custom", message: "err.phone" }), z.NEVER)),
  fulfillment: z.enum(["pickup", "delivery"]),
  scheduledFor: z.iso.datetime({ offset: true, message: "err.time" }),
  address: z.string().trim().max(240).optional(),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.string().min(1, "err.payment"),
  items: z
    .array(z.object({ productId: z.uuid(), optionIds: z.array(z.uuid()).max(30), quantity: z.number().int().min(1).max(50) }))
    .min(1, "err.emptyBag")
    .max(30),
});

export type PlaceOrderResult = { ok: true; number: string; token: string } | { ok: false; error: string; field?: string };

/**
 * Creates the order. Only identifiers and quantities are sent to the database;
 * place_order() re-validates availability, options, the slot and recomputes every price.
 */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const { lang, t } = await getT();
  const parsed = OrderInput.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const msg = issue.message === "err.phone" ? boMobileHint(lang) : issue.message.startsWith("err.") ? t(issue.message as MessageKey) : t("err.check");
    return { ok: false, error: msg, field: String(issue.path[0] ?? "") };
  }
  const o = parsed.data;
  const db = await serverClient();
  // Orders require an account. The database enforces this too (place_order is not granted to anon).
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return { ok: false, error: t("err.signIn"), field: "auth" };
  // Remember the customer's language on their account so emails sent later (payment received) use it.
  if (auth.user.user_metadata?.lang !== lang) await db.auth.updateUser({ data: { lang } }).catch(() => {});
  // Session-aware client: a signed-in customer order is linked to their account (see the customer accounts migration).
  const { data, error } = await db.rpc("place_order", {
    payload: {
      customer: { name: o.name, phone: o.phone },
      fulfillment: o.fulfillment,
      scheduled_for: o.scheduledFor,
      address: o.address ?? null,
      notes: o.notes ?? null,
      payment_method: o.paymentMethod,
      items: o.items.map((i) => ({ product_id: i.productId, option_ids: i.optionIds, quantity: i.quantity })),
    },
  });
  if (error) {
    const code = error.message ?? "";
    const known = /^[A-Z_]+(:.*)?$/.test(code);
    if (!known) console.error("place_order failed", error);
    return { ok: false, error: known ? humanizeDbError(code, lang) : t("err.placeFailed") };
  }
  await Promise.all([notifyNewOrder(data.number, data.token, o.phone), notifyOrderReceived(data.number, data.token, auth.user.email, lang)]);
  return { ok: true, number: data.number, token: data.token };
}

/** The customer taps "I've paid" on the confirmation page. Staff still check their bank before confirming. */
export async function reportPayment(number: string, token: string): Promise<{ ok: true; status: string } | { ok: false; error: string }> {
  const n = z.string().regex(/^NECTAR-\d{4}-\d{4,}$/).safeParse(number);
  const t = z.uuid().safeParse(token);
  const { lang, t: tr } = await getT();
  if (!n.success || !t.success) return { ok: false, error: humanizeDbError("ORDER_NOT_FOUND", lang) };
  const { data, error } = await publicClient().rpc("report_payment", { p_number: n.data, p_token: t.data });
  if (error) {
    const known = /^[A-Z_]+(:.*)?$/.test(error.message ?? "");
    if (!known) console.error("report_payment failed", error);
    return { ok: false, error: known ? humanizeDbError(error.message, lang) : tr("err.generic") };
  }
  if (data === "reported") await notifyPaymentReported(n.data, t.data);
  return { ok: true, status: String(data) };
}
