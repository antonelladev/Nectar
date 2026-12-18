"use client";
import { useCallback, useSyncExternalStore } from "react";
import { messages, type MessageKey } from "./messages";
import { CONTENT_ES } from "./content-es";
import { LANG_COOKIE, fill, type Lang } from "./config";

const EVENT = "nectar-lang";

function read(): Lang {
  return document.documentElement.lang === "en" ? "en" : "es";
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/** The visitor's language. Spanish while prerendering; the real one right after hydration. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => "es");
}

export function setLang(lang: Lang) {
  document.documentElement.lang = lang;
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new Event(EVENT));
}

/** Plain-string translations, for attributes (aria-label, placeholder, alt) and <option>. */
export function useT() {
  const lang = useLang();
  const t = useCallback((k: MessageKey, vars?: Record<string, string | number>) => fill(messages[lang][k], vars), [lang]);
  const tx = useCallback((s: string | null | undefined) => (s ? (lang === "es" ? CONTENT_ES[s.trim()] ?? s : s) : ""), [lang]);
  return { t, tx, lang };
}
