import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import { Drop } from "@/components/brand/Logo";
import { Copyright } from "@/components/site/Copyright";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="grain relative grid min-h-[100svh] place-items-center overflow-hidden bg-forest px-5 text-cream">
      <div aria-hidden="true" className="display pointer-events-none absolute -bottom-[4vw] left-1/2 -translate-x-1/2 whitespace-nowrap text-[30vw] leading-none text-cream/[0.04]">NECTAR</div>
      <div className="relative w-full max-w-sm">
        <Drop className="h-12 w-auto text-nectar" />
        <h1 className="display mt-6 text-6xl">Dashboard</h1>
        <p className="mt-2 text-cream/60">Sign in with your NECTAR staff account.</p>
        <LoginForm />
      </div>
      <Copyright className="absolute inset-x-0 bottom-6 text-center text-xs text-cream/45" />
    </main>
  );
}
