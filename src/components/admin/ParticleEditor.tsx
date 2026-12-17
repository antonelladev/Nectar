"use client";
import { useState } from "react";
import type { ParticleSpec } from "@/lib/catalog/types";

/** Edits a universe's particle list and serialises it into a hidden `particles` field. */
export function ParticleEditor({ initial, library }: { initial: ParticleSpec[]; library: { name: string; src: string }[] }) {
  const [rows, setRows] = useState<ParticleSpec[]>(initial);
  const update = (i: number, patch: Partial<ParticleSpec>) => setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const cell = "h-10 rounded-lg bg-cream/60 px-2 text-sm ring-1 ring-ink/10";
  return (
    <div>
      <input type="hidden" name="particles" value={JSON.stringify(rows)} />
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-cream/40 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.src} alt="" className="h-10 w-10 object-contain" />
            <select aria-label="Ingredient" value={r.src} onChange={(e) => update(i, { src: e.target.value })} className={`${cell} min-w-36 flex-1`}>
              {library.map((l) => <option key={l.src} value={l.src}>{l.name}</option>)}
              {!library.some((l) => l.src === r.src) && <option value={r.src}>{r.src}</option>}
            </select>
            <select aria-label="Layer" value={r.layer} onChange={(e) => update(i, { layer: e.target.value as ParticleSpec["layer"] })} className={cell}>
              <option value="back">Background</option><option value="mid">Middle</option><option value="front">Foreground</option>
            </select>
            <label className="flex items-center gap-1 text-xs">Count<input aria-label="Count" type="number" min={1} max={8} value={r.count} onChange={(e) => update(i, { count: Number(e.target.value) })} className={`${cell} w-14`} /></label>
            <label className="flex items-center gap-1 text-xs">Size<input aria-label="Minimum scale" type="number" step={0.05} min={0.1} max={2} value={r.scale[0]} onChange={(e) => update(i, { scale: [Number(e.target.value), r.scale[1]] })} className={`${cell} w-16`} />–<input aria-label="Maximum scale" type="number" step={0.05} min={0.1} max={2} value={r.scale[1]} onChange={(e) => update(i, { scale: [r.scale[0], Number(e.target.value)] })} className={`${cell} w-16`} /></label>
            <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="ml-auto h-9 rounded-full px-3 text-xs font-bold text-red-700 ring-1 ring-red-200">Remove</button>
          </li>
        ))}
      </ul>
      <button type="button" disabled={rows.length >= 12 || library.length === 0} onClick={() => setRows((r) => [...r, { src: library[0].src, layer: "mid", count: 2, scale: [0.5, 0.8], spin: 30 }])} className="mt-3 h-10 rounded-full px-4 text-xs font-bold uppercase tracking-wider ring-1 ring-ink/15">+ Add ingredient particles</button>
    </div>
  );
}
