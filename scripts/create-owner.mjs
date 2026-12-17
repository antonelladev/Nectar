#!/usr/bin/env node
// Creates (or promotes) a NECTAR staff account. Run locally or from a trusted machine only:
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/create-owner.mjs owner@example.com "Display Name" [owner|manager|staff]
// The password is read from the NECTAR_ADMIN_PASSWORD env var (never pass it as an argument).
// The secret key bypasses RLS: it is used only by this script and never reaches the website.
import { createClient } from "@supabase/supabase-js";

const [email, displayName = "Owner", role = "owner"] = process.argv.slice(2);
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const password = process.env.NECTAR_ADMIN_PASSWORD;

if (!email || !url || !key || !password || !["owner", "manager", "staff"].includes(role)) {
  console.error("Usage: SUPABASE_URL=… SUPABASE_SECRET_KEY=… NECTAR_ADMIN_PASSWORD=… node scripts/create-owner.mjs <email> [name] [owner|manager|staff]");
  process.exit(1);
}
if (password.length < 10) { console.error("Use a password of at least 10 characters."); process.exit(1); }

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let userId;
const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (created.error) {
  if (!/already/i.test(created.error.message)) { console.error(created.error.message); process.exit(1); }
  // Existing user: find it and keep their password unchanged.
  for (let page = 1; !userId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) { console.error(error.message); process.exit(1); }
    userId = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
    if (data.users.length < 200) break;
  }
  if (!userId) { console.error("User exists but could not be found."); process.exit(1); }
  console.log("User already existed; password left unchanged.");
} else {
  userId = created.data.user.id;
}

const { error } = await admin.from("staff_members").upsert({ user_id: userId, display_name: displayName, role, active: true });
if (error) { console.error(error.message); process.exit(1); }
console.log(`✓ ${email} is now ${role}. Sign in at /admin/login.`);
