"use client";
import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp, type AuthState } from "@/app/actions/account";

export function AuthForm({ mode, next }: { mode: "signin" | "signup"; next?: string }) {
  const action = mode === "signup" ? signUp : signIn;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, undefined);
  const field = "h-13 w-full rounded-2xl bg-ivory px-4 text-base ring-1 ring-ink/15 placeholder:text-ink/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-forest-600";
  return (
    <form action={formAction} className="mt-8 space-y-5 rounded-[1.75rem] bg-white p-5 shadow-[0_20px_50px_-30px_rgb(29_33_24/0.35)] ring-1 ring-ink/5 sm:p-7">
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "signup" && (
        <label className="block">
          <span className="eyebrow text-ink/70">Name</span>
          <input name="name" required autoComplete="name" maxLength={60} placeholder="Your name" className={`${field} mt-2`} />
        </label>
      )}
      <label className="block">
        <span className="eyebrow text-ink/70">Email</span>
        <input name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="you@email.com" className={`${field} mt-2`} />
      </label>
      <label className="block">
        <span className="eyebrow text-ink/70">Password</span>
        <input name="password" type="password" required minLength={10} autoComplete={mode === "signup" ? "new-password" : "current-password"} className={`${field} mt-2`} />
        {mode === "signup" && <span className="mt-1.5 block text-xs text-ink/55">At least 10 characters.</span>}
      </label>
      <button type="submit" disabled={pending} className="btn btn-dark h-13 w-full disabled:opacity-60">
        {pending ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
      </button>
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`rounded-xl p-3 text-sm font-semibold ${state.ok ? "bg-sage/60 text-forest-600" : "bg-red-50 text-red-700"}`}>{state.message}</p>
      )}
      <p className="border-t border-ink/10 pt-4 text-center text-sm text-ink/65">
        {mode === "signup" ? <>Already have an account? <Link href={next ? `/cuenta/entrar?next=${encodeURIComponent(next)}` : "/cuenta/entrar"} className="font-bold underline underline-offset-4">Sign in</Link></> : <>New here? <Link href={next ? `/cuenta/entrar?modo=registro&next=${encodeURIComponent(next)}` : "/cuenta/entrar?modo=registro"} className="font-bold underline underline-offset-4">Create an account</Link></>}
      </p>
    </form>
  );
}
