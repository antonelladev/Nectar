export type Lang = "es" | "en";
export const LANGS: Lang[] = ["es", "en"];
export const LANG_COOKIE = "nectar-lang";

/**
 * Runs in <head> before first paint: picks the saved language, else the browser's, and sets <html lang>.
 * Every translated text is rendered in both languages and CSS shows the one matching <html lang>,
 * so pages stay prerendered and switching never reloads or flashes.
 */
export const LANG_BOOT_SCRIPT = `try{var m=document.cookie.match(/(?:^|; )${LANG_COOKIE}=(es|en)/),l=m?m[1]:((navigator.language||"es").toLowerCase().indexOf("es")===0?"es":"en");document.documentElement.lang=l}catch(e){}`;

export function fill(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Dates and times follow the chosen language (money keeps the store's currency format). */
export const dateLocale = (lang: Lang) => (lang === "es" ? "es-BO" : "en-US");
