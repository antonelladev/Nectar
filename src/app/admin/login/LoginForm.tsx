"use client";
import { useActionState } from "react";
import { signIn } from "../actions-auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);
  const input = "h-13 w-full rounded-2xl bg-cream/[0.07] px-5 py-3.5 text-cream ring-1 ring-cream/15 placeholder:text-cream/35 focus:outline-none focus:ring-2 focus:ring-nectar";
  return (
    <form action={action} className="mt-8 space-y-3">
      <label className="block"><span className="sr-only">Email</span><input name="email" type="email" autoComplete="email" required placeholder="Email" className={input} /></label>
      <label className="block"><span className="sr-only">Password</span><input name="password" type="password" autoComplete="current-password" required placeholder="Password" className={input} /></label>
      {state?.error && <p role="alert" className="text-sm text-red-300">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn mt-2 h-13 w-full bg-nectar text-ink">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
