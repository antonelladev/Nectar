import type { UniverseTheme } from "./types";

const FALLBACK: UniverseTheme = {
  word: "NECTAR",
  colors: { primary: "#294D32", secondary: "#8EAB5D", accent: "#E3EBC8", text: "#F5F0E3", surface: "#12261A" },
  particles: [],
  motion: { float: 12, tilt: 4, enter: "rise" },
};

/** Normalises the jsonb theme stored in the database into a complete, safe UniverseTheme. */
export function normalizeTheme(raw: unknown, name: string): UniverseTheme {
  const t = (raw && typeof raw === "object" ? raw : {}) as Partial<UniverseTheme>;
  const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const c = (t.colors ?? {}) as Partial<UniverseTheme["colors"]>;
  return {
    word: (typeof t.word === "string" && t.word.trim()) || name.split(" ")[0].toUpperCase(),
    colors: {
      primary: hex(c.primary, FALLBACK.colors.primary),
      secondary: hex(c.secondary, FALLBACK.colors.secondary),
      accent: hex(c.accent, FALLBACK.colors.accent),
      text: hex(c.text, FALLBACK.colors.text),
      surface: hex(c.surface, FALLBACK.colors.surface),
    },
    background: typeof t.background === "string" ? t.background : undefined,
    splash: typeof t.splash === "string" ? t.splash : undefined,
    particles: Array.isArray(t.particles)
      ? t.particles
          .filter((p) => p && typeof p.src === "string")
          .map((p) => ({
            src: p.src,
            layer: p.layer === "back" || p.layer === "front" ? p.layer : "mid",
            count: Math.max(0, Math.min(8, Number(p.count) || 1)),
            scale: Array.isArray(p.scale) && p.scale.length === 2 ? [Number(p.scale[0]), Number(p.scale[1])] : [0.5, 0.8],
            spin: Number(p.spin) || 20,
          }))
      : [],
    motion: {
      float: Number(t.motion?.float) || FALLBACK.motion.float,
      tilt: Number(t.motion?.tilt) || FALLBACK.motion.tilt,
      enter: t.motion?.enter === "swirl" || t.motion?.enter === "burst" ? t.motion.enter : "rise",
    },
  };
}

export function themeStyle(theme: UniverseTheme): Record<string, string> {
  return {
    "--u-primary": theme.colors.primary,
    "--u-secondary": theme.colors.secondary,
    "--u-accent": theme.colors.accent,
    "--u-text": theme.colors.text,
    "--u-surface": theme.colors.surface,
  };
}
