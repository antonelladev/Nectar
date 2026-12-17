"use client";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center ring-1 ring-ink/5">
      <p className="eyebrow text-red-700">Something went wrong</p>
      <h1 className="display mt-2 text-4xl">This page could not load</h1>
      <p className="mt-3 text-sm text-ink/60">Nothing was changed. Try again; if it keeps happening, share this code with your developer: {error.digest ?? "n/a"}</p>
      <button type="button" onClick={reset} className="mt-6 h-11 rounded-full bg-forest px-5 text-xs font-bold uppercase tracking-[0.14em] text-cream">Try again</button>
    </div>
  );
}
