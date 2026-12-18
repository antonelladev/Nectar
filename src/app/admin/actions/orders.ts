"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/admin/auth";
import type { ActionResult } from "@/components/admin/ActionForm";
import { notifyPaymentReceived } from "@/lib/email/notify";

const STATUSES = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"] as const;

export async function setOrderStatus(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), status: z.enum(STATUSES) }).safeParse({ id: fd.get("id"), status: fd.get("status") });
  if (!parsed.success) return { ok: false, message: "Invalid status." };
  const { db } = await requireRole("staff");
  const { data: current } = await db.from("orders").select("status").eq("id", parsed.data.id).single();
  if (!current) return { ok: false, message: "Order not found." };
  if (["delivered", "cancelled"].includes(current.status)) return { ok: false, message: `This order is already ${current.status}.` };
  const { error } = await db.from("orders").update({ status: parsed.data.status }).eq("id", parsed.data.id);
  if (error?.message?.startsWith("PAYMENT_NOT_RECEIVED")) return { ok: false, message: "Mark the QR payment as received first." };
  if (error) return { ok: false, message: "Could not update the order." };
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.id}`);
  return { ok: true, message: `Marked as ${parsed.data.status}.` };
}

/** Staff checked their bank: the QR payment arrived (or, to undo a mistake, has not). */
export async function setPaymentStatus(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), payment: z.enum(["paid", "awaiting"]) }).safeParse({ id: fd.get("id"), payment: fd.get("payment") });
  if (!parsed.success) return { ok: false, message: "Invalid payment status." };
  const { db } = await requireRole("staff");
  const { data: current } = await db.from("orders").select("status, payment_kind").eq("id", parsed.data.id).single();
  if (!current) return { ok: false, message: "Order not found." };
  if (current.payment_kind !== "bank_qr") return { ok: false, message: "This order is not paid by QR." };
  if (parsed.data.payment === "awaiting" && current.status !== "pending") return { ok: false, message: "Move the order back to pending first." };
  const { error } = await db.from("orders").update({ payment_status: parsed.data.payment }).eq("id", parsed.data.id);
  if (error) return { ok: false, message: "Could not update the payment." };
  if (parsed.data.payment === "paid") await notifyPaymentReceived(db, parsed.data.id);
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.id}`);
  return { ok: true, message: parsed.data.payment === "paid" ? "Payment marked as received." : "Payment marked as not received." };
}
