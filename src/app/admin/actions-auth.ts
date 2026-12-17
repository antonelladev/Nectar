"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";

export async function signIn(_prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const parsed = z.object({ email: z.email(), password: z.string().min(6) }).safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };
  const db = await serverClient();
  const { data, error } = await db.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: "Incorrect email or password." };
  const { data: staff } = await db.from("staff_members").select("active").eq("user_id", data.user.id).maybeSingle();
  if (!staff?.active) {
    await db.auth.signOut();
    return { error: "This account doesn't have access to the NECTAR dashboard." };
  }
  redirect("/admin");
}

export async function signOut() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect("/admin/login");
}
