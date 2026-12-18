"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthState } from "@/app/actions/account";

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const action = mode === "signup" ? signUp : signIn;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, undefined);
  const field = "h-12 w-full rounded-2xl bg-white px-4 text-base ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-forest-600";
  return (
    <form action={formAction} className="mt-8 space-y-4">
      {mode === "signup" && (
        <label className="block">
          <span className="eyebrow text-ink/70">Name</span>
          <input name="name" required autoComplete="name" maxLength={60} className={`${field} mt-2`} />
        </label>
      )}
      <label className="block">
        <span className="eyebrow text-ink/70">Email</span>
        <input name="email" type="email" required autoComplete="email" inputMode="email" className={`${field} mt-2`} />
      </label>
      <label className="block">
        <span className="eyebrow text-ink/70">Password</span>
        <input name="password" type="password" required minLength={10} autoComplete={mode === "signup" ? "new-password" : "current-password"} className={`${field} mt-2`} />
        {mode === "signup" && <span className="mt-1.5 block text-xs text-ink/55">At least 10 characters.</span>}
      </label>
      <button type="submit" disabled={pending} className="btn btn-dark w-full disabled:opacity-60">
        {pending ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
      </button>
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`text-sm font-semibold ${state.ok ? "text-forest-600" : "text-red-700"}`}>{state.message}</p>
      )}
      <p className="pt-2 text-center text-sm text-ink/65">
        {mode === "signup" ? <>Already have an account? <Link href="/cuenta/entrar" className="font-bold underline underline-offset-4">Sign in</Link></> : <>New here? <Link href="/cuenta/entrar?modo=registro" className="font-bold underline underline-offset-4">Create an account</Link></>}
      </p>
    </form>
  );
}
