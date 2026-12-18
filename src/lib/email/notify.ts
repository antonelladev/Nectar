import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicClient } from "@/lib/supabase/public";
import { getSettings } from "@/lib/catalog/queries";
import { formatMoney } from "@/lib/pricing";
import { SITE_URL } from "@/lib/env";
import { sendEmail } from "./send";
import { newOrderEmail, orderReceivedEmail, paymentReceivedEmail, paymentReportedEmail, type OrderForEmail } from "./templates";

async function fmt() {
  const s = await getSettings();
  const when = new Intl.DateTimeFormat(s.locale, { timeZone: s.timezone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  return {
    adminTo: s.contact?.orders_email?.trim() || s.contact?.email?.trim() || null,
    f: { money: (n: number) => formatMoney(Number(n), s.currency, s.locale), when: (iso: string) => when.format(new Date(iso)) },
  };
}

const adminSearch = (number: string) => `${SITE_URL}/admin/orders?status=all&q=${encodeURIComponent(number)}`;

async function publicOrder(number: string, token: string): Promise<OrderForEmail | null> {
  const { data, error } = await publicClient().rpc("get_public_order", { p_number: number, p_token: token });
  return error || !data ? null : (data as OrderForEmail);
}

/** Store owner: a new order arrived. Goes to the contact email in Settings. */
export async function notifyNewOrder(number: string, token: string, phone: string) {
  try {
    const [{ adminTo, f }, order] = await Promise.all([fmt(), publicOrder(number, token)]);
    if (!adminTo || !order) return;
    await sendEmail({ to: adminTo, ...newOrderEmail({ ...order, customer_phone: phone }, adminSearch(number), f) });
  } catch (e) { console.error("notifyNewOrder", e); }
}

/** Customer: we got your order (with the QR reminder when they pay by QR). */
export async function notifyOrderReceived(number: string, token: string, to: string | null | undefined) {
  try {
    if (!to) return;
    const [{ adminTo, f }, order] = await Promise.all([fmt(), publicOrder(number, token)]);
    if (!order) return;
    await sendEmail({ to, replyTo: adminTo ?? undefined, ...orderReceivedEmail(order, `${SITE_URL}/order/${number}?t=${token}`, f) });
  } catch (e) { console.error("notifyOrderReceived", e); }
}

/** Store owner: the customer tapped "I've paid", time to check the bank. */
export async function notifyPaymentReported(number: string, token: string) {
  try {
    const [{ adminTo, f }, order] = await Promise.all([fmt(), publicOrder(number, token)]);
    if (!adminTo || !order) return;
    await sendEmail({ to: adminTo, ...paymentReportedEmail(order, adminSearch(number), f) });
  } catch (e) { console.error("notifyPaymentReported", e); }
}

/** Customer: staff marked the QR payment as received. `db` is the staff session client. */
export async function notifyPaymentReceived(db: SupabaseClient, orderId: string) {
  try {
    const { data: o } = await db.from("orders").select("number, public_token, customer_email").eq("id", orderId).single();
    if (!o?.customer_email) return;
    const [{ adminTo, f }, order] = await Promise.all([fmt(), publicOrder(o.number, o.public_token)]);
    if (!order) return;
    await sendEmail({ to: o.customer_email, replyTo: adminTo ?? undefined, ...paymentReceivedEmail(order, `${SITE_URL}/order/${o.number}?t=${o.public_token}`, f) });
  } catch (e) { console.error("notifyPaymentReceived", e); }
}
