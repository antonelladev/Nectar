"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/admin/auth";
import type { ActionResult } from "@/components/admin/ActionForm";

const STATUSES = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"] as const;

export async function setOrderStatus(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), status: z.enum(STATUSES) }).safeParse({ id: fd.get("id"), status: fd.get("status") });
  if (!parsed.success) return { ok: false, message: "Invalid status." };
  const { db } = await requireRole("staff");
  const { data: current } = await db.from("orders").select("status").eq("id", parsed.data.id).single();
  if (!current) return { ok: false, message: "Order not found." };
  if (["delivered", "cancelled"].includes(current.status)) return { ok: false, message: `This order is already ${current.status}.` };
  const { error } = await db.from("orders").update({ status: parsed.data.status }).eq("id", parsed.data.id);
  if (error) return { ok: false, message: "Could not update the order." };
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.id}`);
  return { ok: true, message: `Marked as ${parsed.data.status}.` };
}
