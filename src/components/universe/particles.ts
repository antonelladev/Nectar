import type { ParticleLayer, UniverseTheme } from "@/lib/catalog/types";

export type PlacedParticle = {
  id: string;
  src: string;
  layer: ParticleLayer;
  x: number;      // % of stage width (centre of particle)
  y: number;      // % of stage height
  size: number;   // vmin-ish base width in "stage units" (see CSS)
  rotate: number; // initial rotation
  spin: number;   // max rotation amplitude while floating
  drift: number;  // px amplitude
  duration: number;
  delay: number;
  blur: number;
  opacity: number;
};

/** Deterministic PRNG so server and client agree on particle placement (no hydration mismatch). */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const LAYER = {
  back:  { size: [5.5, 8],  ring: [0.62, 1.05], blur: 3.5, opacity: 0.7,  drift: 10, dur: [7, 11] },
  mid:   { size: [10, 14],  ring: [0.42, 0.78], blur: 0,   opacity: 1,    drift: 16, dur: [5, 8] },
  front: { size: [15, 20],  ring: [0.82, 1.15], blur: 5,   opacity: 0.95, drift: 22, dur: [6, 9] },
} as const;

/**
 * Places a universe's particles around the cup on an ellipse, keeping the
 * centre column (the cup) and the left info column readable.
 */
export function placeParticles(theme: UniverseTheme, seedKey: string, density = 1): PlacedParticle[] {
  const rand = mulberry32(hash(seedKey));
  const out: PlacedParticle[] = [];
  theme.particles.forEach((spec, si) => {
    const cfg = LAYER[spec.layer];
    const n = Math.max(spec.layer === "mid" ? 1 : 0, Math.round(spec.count * density));
    for (let i = 0; i < n; i++) {
      // spread angles evenly with jitter; skip the bottom-centre where the cup's base sits
      const base = ((i + si * 0.37) / Math.max(n, 1)) * Math.PI * 2;
      let angle = base + (rand() - 0.5) * 0.9;
      const s = Math.sin(angle);
      if (s > 0.75) angle += 0.9; // avoid directly below the cup
      const r = cfg.ring[0] + rand() * (cfg.ring[1] - cfg.ring[0]);
      const x = 50 + Math.cos(angle) * r * 38;
      const y = 48 + Math.sin(angle) * r * 44;
      // keep the left information column clear on wide layouts
      let px = x;
      if (spec.layer === "mid") px = Math.max(px, 39);
      if (spec.layer === "front" && px < 42) px = 100 - px;
      const scale = spec.scale[0] + rand() * (spec.scale[1] - spec.scale[0]);
      out.push({
        id: `${seedKey}-${si}-${i}`,
        src: spec.src,
        layer: spec.layer,
        x: Math.min(96, Math.max(4, px)),
        y: Math.min(92, Math.max(8, y)),
        size: (cfg.size[0] + rand() * (cfg.size[1] - cfg.size[0])) * scale,
        rotate: (rand() - 0.5) * 120,
        spin: (spec.spin ?? 20) * (0.5 + rand() * 0.5),
        drift: cfg.drift * (0.6 + rand() * 0.8),
        duration: cfg.dur[0] + rand() * (cfg.dur[1] - cfg.dur[0]),
        delay: rand() * -6,
        blur: cfg.blur * (spec.layer === "mid" ? 0 : 0.7 + rand() * 0.6),
        opacity: cfg.opacity,
      });
    }
  });
  return out;
}
