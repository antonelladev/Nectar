"use client";
import { useEffect } from "react";

/** Lets a page set the navbar colours (the hero does this per universe). */
export function NavTone({ fg, bg }: { fg: string; bg: string }) {
  useEffect(() => {
    const s = document.documentElement.style;
    s.setProperty("--nav-fg", fg);
    s.setProperty("--nav-bg", bg);
    return () => { s.removeProperty("--nav-fg"); s.removeProperty("--nav-bg"); };
  }, [fg, bg]);
  return null;
}
