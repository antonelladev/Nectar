"use client";
import { setLang, useLang } from "@/lib/i18n/client";
import type { Lang } from "@/lib/i18n/config";

const OPTIONS: { lang: Lang; short: string; label: string }[] = [
  { lang: "es", short: "ES", label: "Español" },
  { lang: "en", short: "EN", label: "English" },
];

/** Español / English toggle. The choice is saved in a cookie for a year. */
export function LanguageSwitch({ size = "sm", className = "" }: { size?: "sm" | "lg"; className?: string }) {
  const lang = useLang();
  return (
    <div role="group" aria-label={lang === "en" ? "Language" : "Idioma"} className={`inline-flex items-center rounded-full p-0.5 ring-1 ring-current/25 ${className}`}>
      {OPTIONS.map((o) => {
        const on = o.lang === lang;
        return (
          <button
            key={o.lang}
            type="button"
            lang={o.lang}
            onClick={() => setLang(o.lang)}
            aria-pressed={on}
            title={o.label}
            className={`rounded-full font-bold uppercase tracking-[0.14em] transition-colors ${size === "lg" ? "px-5 py-2.5 text-sm" : "px-2.5 py-1.5 text-[0.68rem]"} ${on ? "bg-[var(--nav-fg,#141210)] text-[var(--nav-bg,#f5f0e3)]" : "opacity-70 hover:opacity-100"}`}
          >
            <span aria-hidden="true">{size === "lg" ? o.label : o.short}</span>
            <span className="sr-only">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
