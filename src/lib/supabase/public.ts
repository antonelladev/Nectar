import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, assertSupabaseEnv } from "@/lib/env";

/**
 * Cookie-less anonymous client for cacheable public reads (catalog, content, settings)
 * and for the public RPCs (place_order, quote_cart, available_slots). RLS applies.
 */
export function publicClient() {
  assertSupabaseEnv();
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
