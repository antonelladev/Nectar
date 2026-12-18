"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/env";
import { safeNext } from "@/lib/safeNext";
import { getT } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/messages";

const issueKey = (m: string): MessageKey => (m === "auth.errEmail" || m === "auth.errPassword" ? m : "auth.errEmail");

export type AuthState = { ok: boolean; message: string } | undefined;

const Credentials = z.object({
  email: z.email("auth.errEmail").max(120),
  password: z.string().min(10, "auth.errPassword").max(72),
});

export async function signUp(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const { lang, t } = await getT();
  const parsed = Credentials.safeParse({ email: fd.get("email"), password: fd.get("password") });
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  if (!parsed.success) return { ok: false, message: t(issueKey(parsed.error.issues[0].message)) };
  if (name.length < 2) return { ok: false, message: t("auth.errName") };
  const next = safeNext(fd.get("next"));
  const db = await serverClient();
  const { data, error } = await db.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: name, lang }, emailRedirectTo: `${SITE_URL}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) return { ok: false, message: t(/already/i.test(error.message) ? "auth.errExists" : "auth.errCreate") };
  if (!data.session) return { ok: true, message: t("auth.checkInbox") };
  redirect(next);
}

export async function signIn(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const { t } = await getT();
  const parsed = Credentials.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { ok: false, message: t(issueKey(parsed.error.issues[0].message)) };
  const db = await serverClient();
  const { error } = await db.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, message: t("auth.errMatch") };
  redirect(safeNext(fd.get("next")));
}

export async function signOutCustomer() {
  const db = await serverClient();
  await db.auth.signOut();
  redirect("/");
}
