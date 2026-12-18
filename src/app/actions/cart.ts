"use server";
import { z } from "zod";
import { publicClient } from "@/lib/supabase/public";
import { humanizeDbError } from "@/lib/errors";
import { getLang } from "@/lib/i18n/server";

const Items = z
  .array(z.object({ key: z.string().max(400), productId: z.uuid(), optionIds: z.array(z.uuid()).max(30), quantity: z.number().int().min(1).max(50) }))
  .max(30);

export type QuoteResult = { key: string; ok: boolean; unitPrice?: number; error?: string }[];

/** Re-prices the browser cart against the database (the browser's prices are never trusted). */
export async function quoteCart(input: unknown): Promise<QuoteResult> {
  const items = Items.parse(input);
  if (items.length === 0) return [];
  const { data, error } = await publicClient().rpc("quote_cart", {
    p_items: items.map((i) => ({ key: i.key, product_id: i.productId, option_ids: i.optionIds, quantity: i.quantity })),
  });
  if (error) throw new Error("Could not refresh prices");
  const lang = await getLang();
  return (data.lines as Array<Record<string, unknown>>).map((l) => ({
    key: String(l.key),
    ok: Boolean(l.ok),
    unitPrice: l.ok ? Number(l.unit_price) : undefined,
    error: l.ok ? undefined : humanizeDbError(String(l.error ?? ""), lang),
  }));
}

