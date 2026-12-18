"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/env";
import { safeNext } from "@/lib/safeNext";

export type AuthState = { ok: boolean; message: string } | undefined;

const Credentials = z.object({
  email: z.email("Enter a valid email address.").max(120),
  password: z.string().min(10, "Use at least 10 characters.").max(72),
});

export async function signUp(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = Credentials.safeParse({ email: fd.get("email"), password: fd.get("password") });
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  if (name.length < 2) return { ok: false, message: "Tell us your name so we can greet you at pickup." };
  const next = safeNext(fd.get("next"));
  const db = await serverClient();
  const { data, error } = await db.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: name }, emailRedirectTo: `${SITE_URL}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) return { ok: false, message: /already/i.test(error.message) ? "That email already has an account. Sign in instead." : "We couldn't create the account. Please try again." };
  if (!data.session) return { ok: true, message: "Check your inbox and tap the link to confirm your email. It brings you right back here." };
  redirect(next);
}

export async function signIn(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = Credentials.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const db = await serverClient();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, message: "Email or password doesn't match." };
  redirect(safeNext(fd.get("next")));
}

export async function signOutCustomer() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect("/");
}
