import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const ALLOWED = new Map([["image/webp", "webp"], ["image/png", "png"], ["image/jpeg", "jpg"], ["image/avif", "avif"]]);
const MAX_BYTES = 5 * 1024 * 1024;

/** Uploads an admin image to the public `media` bucket (RLS: managers only) and returns its public URL. */
export async function uploadMedia(db: SupabaseClient, file: File | null, folder: string, baseName: string): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new Error("Images must be WebP, PNG, JPEG or AVIF.");
  if (file.size > MAX_BYTES) throw new Error("Images must be 5 MB or smaller.");
  const safe = baseName.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 40) || "image";
  const path = `${folder}/${safe}-${Date.now()}.${ext}`;
  const { error } = await db.storage.from("media").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return db.storage.from("media").getPublicUrl(path).data.publicUrl;
}
