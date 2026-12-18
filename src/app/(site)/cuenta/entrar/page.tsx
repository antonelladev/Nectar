import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "./AuthForm";
import { NavTone } from "@/components/site/NavTone";

export const metadata: Metadata = { title: "Sign in", description: "Sign in or create a NECTAR account to see your orders.", robots: { index: false, follow: false } };

export default function AccountEntryPage({ searchParams }: PageProps<"/cuenta/entrar">) {
  return (
    <>
      <NavTone fg="#1d2118" bg="#e6ebd8" />
      <main className="mx-auto max-w-md px-5 pb-24 pt-32 md:pt-40">
        <p className="eyebrow text-forest-600">Your NECTAR</p>
        <h1 className="display mt-3 text-6xl md:text-7xl">Welcome back.</h1>
        <p className="serif-accent mt-2 text-2xl text-forest-600">Every order, in one place.</p>
        <Suspense fallback={null}>
          <Mode searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Mode({ searchParams }: { searchParams: PageProps<"/cuenta/entrar">["searchParams"] }) {
  const sp = await searchParams;
  const mode = sp.modo === "registro" ? "signup" : "signin";
  // key: switching modes by client navigation must remount the form, or useActionState keeps the previous action.
  return <AuthForm key={mode} mode={mode} />;
}
