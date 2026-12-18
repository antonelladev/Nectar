"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Option, OptionGroup, Product } from "@/lib/catalog/types";
import { themeStyle } from "@/lib/catalog/theme";
import { defaultSelection, selectedOptions, unitPrice } from "@/lib/pricing";
import { lineFromSelection } from "@/lib/cart/fromProduct";
import { useCart } from "@/lib/cart/store";
import { useMoney } from "@/components/site/StoreProvider";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { T, Tx } from "@/components/i18n/T";
import { useT } from "@/lib/i18n/client";

/** Positions (in % of the preview) where add-on ingredients orbit the cup. */
const ORBIT = [
  { x: 20, y: 22 }, { x: 80, y: 18 }, { x: 14, y: 52 }, { x: 86, y: 48 }, { x: 24, y: 80 },
  { x: 78, y: 78 }, { x: 34, y: 10 }, { x: 66, y: 8 }, { x: 8, y: 34 }, { x: 92, y: 66 },
];

export function Customizer({ product }: { product: Product }) {
  const [sel, setSel] = useState<Record<string, string[]>>(() => defaultSelection(product));
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const add = useCart((s) => s.add);
  const money = useMoney();
  const reduced = useReducedMotion();
  const { t, tx } = useT();
  const c = product.theme.colors;

  const price = unitPrice(product, sel);
  const chosen = selectedOptions(product, sel);
  const sizeOpt = chosen.find((o) => o.layerKind === "size");
  const scale = Number(sizeOpt?.meta.scale ?? 1);
  const sweetness = chosen.find((o) => o.layerKind === "sweetness");
  const milk = chosen.find((o) => o.layerKind === "milk");

  // Visual add-ons: every chosen option with a transparent layer image becomes orbiting ingredients.
  const addOns = (() => {
    const out: { key: string; src: string; label: string; slot: number }[] = [];
    let slot = 0;
    for (const o of chosen) {
      if (!o.layerImage || o.layerKind === "size") continue;
      const count = Math.min(3, Number(o.meta.count ?? 2));
      for (let i = 0; i < count; i++) out.push({ key: `${o.id}-${i}`, src: o.layerImage, label: o.name, slot: slot++ % ORBIT.length });
    }
    return out;
  })();

  const toggle = (g: OptionGroup, o: Option) => {
    setAdded(false);
    setSel((s) => {
      const cur = s[g.id] ?? [];
      if (g.selection === "single") return { ...s, [g.id]: g.required || !cur.includes(o.id) ? [o.id] : [] };
      if (cur.includes(o.id)) return { ...s, [g.id]: cur.filter((id) => id !== o.id) };
      if (g.maxSelect && cur.length >= g.maxSelect) return s;
      return { ...s, [g.id]: [...cur, o.id] };
    });
  };

  const onAdd = () => {
    add(lineFromSelection(product, sel), qty);
    setAdded(true);
  };

  return (
    <section className="relative min-h-[100svh] overflow-clip pt-16 md:pt-20" style={{ ...themeStyle(product.theme), background: c.primary, color: c.text }} aria-labelledby="product-title">
      <div className="mx-auto grid max-w-[1600px] gap-6 px-5 pb-16 md:px-10 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        {/* PREVIEW */}
        <div className="relative lg:sticky lg:top-20 lg:h-[calc(100svh-6rem)]">
          <div className="grain relative h-[62svh] overflow-hidden rounded-[2rem] lg:h-full" style={{ background: `radial-gradient(110% 80% at 50% 40%, ${c.secondary}, ${c.primary} 58%, ${c.surface})` }}>
            {product.theme.background && <Image src={product.theme.background} alt="" fill sizes="60vw" className="scale-110 object-cover opacity-40 mix-blend-soft-light" />}
            <div aria-hidden="true" className="display pointer-events-none absolute inset-x-0 top-[8%] text-center leading-none" style={{ color: `color-mix(in oklab, ${c.accent} 30%, transparent)`, fontSize: `min(${Math.min(30, 85 / product.theme.word.length)}vw, ${Math.min(16, 60 / product.theme.word.length)}rem)` }}>
              {product.theme.word}
            </div>

            {/* Spotlight on the cup: lifts the preview from the page and gives it depth. */}
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[30%] h-[62%] w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-3xl" style={{ background: `radial-gradient(closest-side, ${c.accent}55, transparent)` }} />
            {product.image ? (
              <motion.div
                className="absolute bottom-[5%] left-1/2 aspect-[895/1120] h-[88%] origin-bottom"
                style={{ x: "-50%" }}
                animate={{ scale: scale * 0.92 }}
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 16 }}
              >
                <div className="absolute -bottom-[1%] left-1/2 h-[5%] w-[48%] -translate-x-1/2 rounded-[50%] bg-black/40 blur-xl" />
                <Image src={product.image} alt={t("custom.alt", { name: product.name })} fill priority sizes="(max-width: 1024px) 80vw, 40vw" className="object-contain drop-shadow-[0_40px_50px_rgba(0,0,0,0.35)]" />
              </motion.div>
            ) : (
              <div className="absolute inset-0 grid place-items-center px-10 text-center">
                <p className="serif-accent text-3xl"><T k="custom.noPhoto" /></p>
              </div>
            )}

            <AnimatePresence>
              {addOns.map((a, i) => (
                <motion.div
                  key={a.key}
                  className="pointer-events-none absolute w-[15%] max-w-28"
                  style={{ left: `${ORBIT[a.slot].x}%`, top: `${ORBIT[a.slot].y}%`, x: "-50%", y: "-50%" }}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.2, rotate: -60, y: "10%" }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: (i % 2 ? 1 : -1) * 14, y: ["-50%", "-62%", "-50%"] }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.3, rotate: 50, transition: { duration: 0.3 } }}
                  transition={reduced ? { duration: 0.2 } : { type: "spring", stiffness: 180, damping: 14, y: { duration: 4 + (i % 3), repeat: Infinity, ease: "easeInOut" } }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.src} alt="" className="w-full drop-shadow-[0_14px_18px_rgba(0,0,0,0.3)]" />
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="absolute inset-x-3 bottom-3 flex flex-nowrap items-center gap-1.5 overflow-hidden md:inset-x-6 md:bottom-6 md:flex-wrap md:gap-2">
              {sizeOpt && <Badge><Tx>{sizeOpt.name}</Tx></Badge>}
              {milk && <Badge><Tx>{milk.name}</Tx></Badge>}
              {sweetness && <SweetMeter level={Number(sweetness.meta.level ?? 2)} label={tx(sweetness.name)} />}
            </div>
          </div>
        </div>

        {/* CONTROLS */}
        <div className="pt-2 lg:pt-10">
          <p className="eyebrow opacity-75"><Tx>{product.subtitle}</Tx></p>
          <h1 id="product-title" className="display mt-3 text-[clamp(3.6rem,8vw,7.5rem)]">{product.name}</h1>
          {product.headline && <p className="serif-accent mt-2 text-[clamp(1.6rem,3vw,2.4rem)] leading-tight"><Tx map={(h) => h.charAt(0) + h.slice(1).toLowerCase()}>{product.headline}</Tx></p>}
          <p className="mt-5 max-w-xl leading-relaxed opacity-80"><Tx>{product.longDescription ?? product.description}</Tx></p>
          {!product.available && <p className="mt-5 inline-block rounded-full bg-black/25 px-4 py-2 text-sm font-semibold"><T k="custom.unavailable" /></p>}

          <div className="mt-10 space-y-9">
            {product.groups.map((g) => (
              <fieldset key={g.id}>
                <legend className="flex w-full items-baseline justify-between">
                  <span className="eyebrow"><Tx>{g.name}</Tx></span>
                  <span className="text-xs opacity-60">
                    {g.selection === "single" ? <T k={g.required ? "custom.chooseOne" : "custom.optional"} /> : g.maxSelect ? <T k="custom.upTo" vars={{ n: g.maxSelect }} /> : <T k="custom.chooseAny" />}
                  </span>
                </legend>
                <div className={`mt-3 grid gap-2 ${g.slug === "size" ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3"}`}>
                  {g.options.map((o) => {
                    const on = sel[g.id]?.includes(o.id) ?? false;
                    const full = g.selection === "multiple" && !on && !!g.maxSelect && (sel[g.id]?.length ?? 0) >= g.maxSelect;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => toggle(g, o)}
                        disabled={!o.available || full}
                        aria-pressed={on}
                        className={`group relative flex min-h-14 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left transition-all duration-300 ${on ? "bg-[var(--u-text)] text-[var(--u-primary)] shadow-lg" : "ring-1 ring-[var(--u-text)]/25 hover:ring-[var(--u-text)]/60"} disabled:cursor-not-allowed disabled:opacity-35`}
                      >
                        {o.layerImage && o.layerKind !== "size" && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={o.layerImage} alt="" className="h-8 w-8 shrink-0 object-contain" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold leading-tight"><Tx>{o.name}</Tx></span>
                          <span className="block text-xs opacity-70">
                            {!o.available ? <T k="custom.optUnavailable" /> : o.priceDelta === 0 ? <T k="custom.included" /> : `${o.priceDelta > 0 ? "+" : "−"}${money(Math.abs(o.priceDelta))}`}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="z-10 mt-10 rounded-[1.75rem] p-4 shadow-2xl md:sticky md:bottom-3 md:mt-12 md:p-5" style={{ background: c.surface }}>
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-full ring-1 ring-[var(--u-text)]/30">
                <button type="button" className="grid h-12 w-11 place-items-center text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={t("custom.less")}>−</button>
                <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
                <button type="button" className="grid h-12 w-11 place-items-center text-xl" onClick={() => setQty((q) => Math.min(50, q + 1))} aria-label={t("custom.more")}>+</button>
              </div>
              <button type="button" onClick={onAdd} disabled={!product.available || !product.image} className="btn btn-solid h-12 flex-1">
                <T k={added ? "custom.added" : "product.add"} /> · {money(price * qty)}
              </button>
            </div>
            <p className="mt-2.5 px-1 text-xs opacity-65" aria-live="polite">
              {money(product.basePrice)} <T k="custom.base" />{chosen.filter((o) => o.priceDelta !== 0).map((o) => ` ${o.priceDelta > 0 ? "+" : "−"} ${tx(o.name)} ${money(Math.abs(o.priceDelta))}`).join("")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="glass rounded-full px-3.5 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em]">{children}</span>;
}

function SweetMeter({ level, label }: { level: number; label: string }) {
  const { t } = useT();
  return (
    <span className="glass flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em]" aria-label={t("custom.sweetness", { label })}>
      <T k="custom.sweet" />
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((i) => <span key={i} className={`h-2 w-2 rounded-full ${i <= level ? "bg-current" : "bg-current/25"}`} />)}
      </span>
    </span>
  );
}
