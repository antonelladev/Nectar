import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "./AuthForm";
import { NavTone } from "@/components/site/NavTone";
import { safeNext } from "@/lib/safeNext";

export const metadata: Metadata = { title: "Sign in", description: "Sign in or create a NECTAR account to see your orders.", robots: { index: false, follow: false } };

export default function AccountEntryPage({ searchParams }: PageProps<"/cuenta/entrar">) {
  return (
    <>
      <NavTone fg="#1d2118" bg="#e6ebd8" />
      <main className="min-h-[100svh] bg-cream px-5 pb-20 pt-28 md:pt-40">
        <div className="mx-auto max-w-md">
          <Suspense fallback={<Intro mode="signin" />}>
            <Mode searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function Mode({ searchParams }: { searchParams: PageProps<"/cuenta/entrar">["searchParams"] }) {
  const sp = await searchParams;
  const mode = sp.modo === "registro" ? "signup" : "signin";
  const next = typeof sp.next === "string" ? safeNext(sp.next) : undefined;
  const forCheckout = next === "/checkout";
  // key: switching modes by client navigation must remount the form, or useActionState keeps the previous action.
  return (
    <>
      <Intro mode={mode} />
      {forCheckout && (
        <p className="mt-6 rounded-2xl bg-sage/70 p-4 text-sm font-semibold text-forest-600">
          Sign in or create a free account to place your order. Your bag is saved.
        </p>
      )}
      <AuthForm key={mode} mode={mode} next={next} />
    </>
  );
}

function Intro({ mode }: { mode: "signin" | "signup" }) {
  return (
    <header>
      <p className="eyebrow text-forest-600">Your NECTAR</p>
      <h1 className="display mt-3 text-[clamp(3rem,14vw,4.5rem)] leading-[0.9]">{mode === "signup" ? "Join NECTAR." : "Welcome back."}</h1>
      <p className="serif-accent mt-3 text-xl text-forest-600 md:text-2xl">
        {mode === "signup" ? "Keep every order in one place." : "Every order, in one place."}
      </p>
    </header>
  );
}
