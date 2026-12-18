"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import type { Product } from "@/lib/catalog/types";
import { themeStyle } from "@/lib/catalog/theme";
import { defaultSelection, unitPrice } from "@/lib/pricing";
import { lineFromSelection } from "@/lib/cart/fromProduct";
import { useCart } from "@/lib/cart/store";
import { useMoney } from "@/components/site/StoreProvider";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { placeParticles, type PlacedParticle } from "@/components/universe/particles";
import { T, Tx } from "@/components/i18n/T";
import { useT } from "@/lib/i18n/client";

type HeroContent = { eyebrow?: string; cta_primary?: string; cta_secondary?: string; hint?: string };

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const pad = (n: number) => String(n).padStart(2, "0");
const DEPTH = { back: 10, word: -8, cup: 14, mid: 22, front: 40 } as const;

const BRAND_NAV = { fg: "#1d2118", bg: "#cfe38e" };

export function Hero({ universes, content }: { universes: Product[]; content: HeroContent }) {
  const total = universes.length;
  const [index, setIndex] = useState(0);
  const [infoIndex, setInfoIndex] = useState(0);
  // 0 until mounted: particles are client-only, so phones never render (and then throw away) the desktop set.
  const [density, setDensity] = useState(0);
  const [sizeByProduct, setSizeByProduct] = useState<Record<string, string>>({});
  const reduced = useReducedMotion();
  const money = useMoney();
  const addToCart = useCart((s) => s.add);
  const { t, tx } = useT();

  const rootRef = useRef<HTMLElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const infoRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const current = useRef(0);
  const queued = useRef<number | null>(null);
  const goRef = useRef<(target: number, dirHint?: 1 | -1) => void>(() => {});

  const placed = useMemo(
    () => universes.map((u) => (density ? placeParticles(u.theme, u.id, density) : [])),
    [universes, density],
  );

  // Fewer particles on smaller screens.
  useEffect(() => {
    const set = () => setDensity(window.innerWidth < 768 ? 0.35 : window.innerWidth < 1280 ? 0.8 : 1);
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);

  // Navbar adopts the universe's colours.
  // Below the hero the navbar switches to the brand lime instead of keeping the last drink's colour.
  const pastHero = useRef(false);
  const applyNavColors = useCallback((u: Product) => {
    if (pastHero.current) return;
    const root = document.documentElement.style;
    root.setProperty("--nav-fg", u.theme.colors.text);
    root.setProperty("--nav-bg", u.theme.colors.primary);
  }, []);
  useEffect(() => {
    if (universes[0]) applyNavColors(universes[0]);
    return () => {
      document.documentElement.style.removeProperty("--nav-fg");
      document.documentElement.style.removeProperty("--nav-bg");
    };
  }, [universes, applyNavColors]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(([entry]) => {
      pastHero.current = !entry.isIntersecting;
      const s = document.documentElement.style;
      if (pastHero.current) { s.setProperty("--nav-fg", BRAND_NAV.fg); s.setProperty("--nav-bg", BRAND_NAV.bg); }
      else if (universes[current.current]) applyNavColors(universes[current.current]);
    }, { rootMargin: "-80px 0px 0px 0px" });
    io.observe(root);
    return () => io.disconnect();
  }, [universes, applyNavColors]);

  // Initial state. Ambient floating is pure CSS (see .hero-float in globals.css): it runs on the
  // compositor, so idle frames cost no JavaScript or style work on phones.
  useIsoLayoutEffect(() => {
    const ctx = gsap.context(() => {
      stageRefs.current.forEach((stage, i) => {
        if (!stage) return;
        gsap.set(stage, { autoAlpha: i === current.current ? 1 : 0, zIndex: i === current.current ? 2 : 1 });
      });
    }, rootRef);
    return () => ctx.revert();
  }, [universes, placed, reduced]);

  // Pointer parallax (desktop, fine pointers only).
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced || !window.matchMedia("(pointer: fine)").matches) return;
    const movers = Array.from(root.querySelectorAll<HTMLElement>("[data-depth]")).map((el) => ({
      depth: Number(el.dataset.depth),
      x: gsap.quickTo(el, "x", { duration: 1.1, ease: "power3.out" }),
      y: gsap.quickTo(el, "y", { duration: 1.1, ease: "power3.out" }),
    }));
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      movers.forEach((m) => { m.x(-nx * m.depth * 2); m.y(-ny * m.depth * 1.4); });
    };
    root.addEventListener("pointermove", onMove);
    return () => root.removeEventListener("pointermove", onMove);
  }, [reduced, placed]);

  const go = useCallback(
    (target: number, dirHint?: 1 | -1) => {
      if (total < 2) return;
      const next = ((target % total) + total) % total;
      const prev = current.current;
      if (next === prev) return;
      if (busy.current) { queued.current = next; return; }
      busy.current = true;
      const dir = dirHint ?? (((next - prev + total) % total) <= total / 2 ? 1 : -1);
      const out = stageRefs.current[prev]!;
      const inn = stageRefs.current[next]!;
      current.current = next;
      setIndex(next);

      const finish = () => {
        busy.current = false;
        if (queued.current !== null) { const q = queued.current; queued.current = null; goRef.current(q); }
      };

      if (reduced) {
        gsap.timeline({ onComplete: finish })
          .set(inn, { zIndex: 2 }).set(out, { zIndex: 1 })
          .to(infoRef.current, { autoAlpha: 0, duration: 0.15 })
          .call(() => { setInfoIndex(next); applyNavColors(universes[next]); })
          .to(inn, { autoAlpha: 1, duration: 0.35 }, 0)
          .to(out, { autoAlpha: 0, duration: 0.35 }, 0)
          .to(infoRef.current, { autoAlpha: 1, duration: 0.2 }, 0.3);
        return;
      }

      const vw = window.innerWidth;
      const origin = dir > 0 ? "82% 52%" : "18% 52%";
      const q = (el: HTMLElement, sel: string) => Array.from(el.querySelectorAll<HTMLElement>(sel));
      const outParticles = q(out, "[data-p-move]");
      const inParticles = q(inn, "[data-p-move]");
      const awayX = (el: HTMLElement) => (Number(el.dataset.x) - 50) / 50;
      const awayY = (el: HTMLElement) => (Number(el.dataset.y) - 50) / 50;

      gsap.set(inn, { autoAlpha: 1, zIndex: 2 });
      gsap.set(out, { zIndex: 1 });

      // Phones: no animated blur (a full repaint every frame on mobile GPUs).
      const lite = window.matchMedia("(max-width: 767px)").matches;
      const tl = gsap.timeline({
        defaults: { overwrite: "auto" },
        onComplete: () => {
          gsap.set(out, { autoAlpha: 0 });
          gsap.set([...outParticles, ...q(out, "[data-cup-move]"), ...q(out, "[data-letter]")], { clearProps: "transform,opacity,visibility,filter" });
          finish();
        },
      });

      if (lite) tl.timeScale(1.3);
      // 1. Radial colour expansion of the incoming universe.
      // Phones: a cross-fade (composited) instead of an animated clip-path (full-screen repaint per frame).
      if (lite) tl.fromTo(q(inn, "[data-bg]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9, ease: "power2.inOut" }, 0);
      else tl.fromTo(q(inn, "[data-bg]"), { clipPath: `circle(0% at ${origin})` }, { clipPath: `circle(150% at ${origin})`, duration: 1.3, ease: "power3.inOut" }, 0);
      // 2. Outgoing beverage leaves in the direction of travel.
      tl.to(q(out, "[data-cup-move]"), { x: -dir * vw * 0.42, rotation: -dir * 16, scale: 0.78, autoAlpha: 0, ...(lite ? {} : { filter: "blur(6px)" }), duration: 0.85, ease: "power3.in" }, 0);
      tl.to(q(out, "[data-letter]"), { xPercent: -dir * 40, autoAlpha: 0, duration: 0.6, ease: "power2.in", stagger: { each: 0.025, from: dir > 0 ? "start" : "end" } }, 0);
      tl.to(outParticles, {
        x: (_i, el) => awayX(el) * vw * 0.35 - dir * vw * 0.25,
        y: (_i, el) => awayY(el) * 220,
        rotation: () => gsap.utils.random(-90, 90),
        autoAlpha: 0, duration: 0.85, ease: "power2.in", stagger: 0.012,
      }, 0);
      // 3. Info panel out, swap, in.
      tl.to(infoRef.current ? q(infoRef.current, "[data-info]") : [], { y: -18, autoAlpha: 0, duration: 0.35, ease: "power2.in", stagger: 0.025 }, 0);
      tl.call(() => { setInfoIndex(next); applyNavColors(universes[next]); }, [], 0.45);
      // 4. Incoming typography, beverage and ingredients.
      tl.fromTo(q(inn, "[data-letter]"), { yPercent: 105, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.05, ease: "expo.out", stagger: { each: 0.045, from: dir > 0 ? "start" : "end" } }, 0.4);
      tl.fromTo(q(inn, "[data-cup-move]"), { x: dir * vw * 0.45, rotation: dir * 14, scale: 0.8, autoAlpha: 0, ...(lite ? {} : { filter: "blur(4px)" }) },
        { x: 0, rotation: 0, scale: 1, autoAlpha: 1, ...(lite ? {} : { filter: "blur(0px)" }), duration: 1.35, ease: "expo.out" }, 0.42);
      tl.fromTo(inParticles, {
        x: (_i, el) => dir * vw * 0.3 + awayX(el) * 160,
        y: (_i, el) => awayY(el) * 160 + 40,
        scale: 0.4, rotation: () => gsap.utils.random(-120, 120), autoAlpha: 0,
      }, { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 1.4, ease: "expo.out", stagger: { each: 0.03, from: "random" } }, 0.5);
    },
    [total, reduced, universes, applyNavColors],
  );
  useEffect(() => { goRef.current = go; }, [go]);

  // Animate info in whenever it changes.
  useIsoLayoutEffect(() => {
    if (!infoRef.current || reduced) return;
    gsap.fromTo(infoRef.current.querySelectorAll("[data-info]"), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: "expo.out", stagger: 0.05 });
  }, [infoIndex, reduced]);

  // Keyboard navigation while the hero is on screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [role=dialog]")) return;
      const r = rootRef.current?.getBoundingClientRect();
      if (!r || r.bottom < 100 || r.top > window.innerHeight * 0.5) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(current.current + 1, 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(current.current - 1, -1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // Drag / swipe.
  const drag = useRef<{ x: number; y: number; id: number; active: boolean; locked: "x" | "y" | null } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button, input, label, select")) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, active: true, locked: null };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d?.active || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.locked && Math.hypot(dx, dy) > 8) {
      d.locked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.locked === "x") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    // While a swap is running, still recognise the swipe (go() queues it), just don't tilt.
    if (d.locked !== "x" || reduced || busy.current) return;
    const stage = stageRefs.current[current.current];
    const cup = stage?.querySelector("[data-cup-tilt]");
    if (cup) gsap.to(cup, { x: dx * 0.22, rotation: gsap.utils.clamp(-9, 9, dx * 0.03), duration: 0.4, ease: "power3.out", overwrite: "auto" });
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const stage = stageRefs.current[current.current];
    const cup = stage?.querySelector("[data-cup-tilt]");
    if (cup) gsap.to(cup, { x: 0, rotation: 0, duration: 0.9, ease: "elastic.out(1, 0.6)" });
    if (d.locked === "x" && Math.abs(dx) > 60) go(current.current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  };

  if (total === 0) return null;
  const info = universes[infoIndex];
  const sizeGroup = info.groups.find((g) => g.slug === "size");
  const baseSel = defaultSelection(info);
  const chosenSize = sizeGroup ? sizeByProduct[info.id] ?? baseSel[sizeGroup.id]?.[0] : undefined;
  const sel = sizeGroup && chosenSize ? { ...baseSel, [sizeGroup.id]: [chosenSize] } : baseSel;
  const price = unitPrice(info, sel);
  const active = universes[index];

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label={t("hero.label")}
      className="relative h-[100svh] min-h-[620px] w-full touch-pan-y select-none overflow-clip text-[var(--u-text)]"
      style={themeStyle(active.theme)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {universes.map((u, i) => (
        <Stage
          key={u.id}
          product={u}
          particles={placed[i]}
          priority={i === 0}
          ref={(el) => { stageRefs.current[i] = el; }}
          hidden={i !== index}
          initiallyVisible={i === 0}
        />
      ))}

      {/* Readability veil for the info column */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-[3] w-[55%] bg-gradient-to-r from-black/35 via-black/12 to-transparent max-md:hidden" />

      {/* LEFT: product information */}
      <div
        ref={infoRef}
        aria-live="polite"
        className="absolute z-10 [text-shadow:0_1px_18px_rgb(0_0_0/0.28)] max-md:inset-x-5 max-md:bottom-[8.2rem] md:left-10 md:top-1/2 md:w-[min(30rem,32vw)] md:-translate-y-[46%] xl:left-16"
      >
        <div data-info className="flex items-center gap-3 text-[var(--u-text)]/80">
          <span className="display text-2xl tabular-nums md:text-3xl">{pad(infoIndex + 1)}</span>
          <span className="h-px w-10 bg-current/50" />
          <span className="eyebrow"><Tx>{info.subtitle ?? content.eyebrow}</Tx></span>
        </div>
        <h1 data-info className="display mt-2 text-[clamp(3.4rem,13vw,4.5rem)] md:mt-4 md:text-[clamp(4rem,6.4vw,7.5rem)]">
          {info.name}
        </h1>
        {info.headline && (
          <p data-info className="serif-accent mt-1 text-[clamp(1.4rem,5vw,1.7rem)] leading-tight md:mt-3 md:text-[clamp(1.6rem,2.3vw,2.4rem)]">
            <Tx map={(h) => h.charAt(0) + h.slice(1).toLowerCase()}>{info.headline}</Tx>
          </p>
        )}
        <p data-info className="mt-4 hidden max-w-md text-[0.97rem] leading-relaxed text-[var(--u-text)]/80 md:block"><Tx>{info.description}</Tx></p>
        <ul data-info className="mt-5 hidden flex-wrap gap-2 md:flex" aria-label={t("product.ingredients")}>
          {info.ingredients.slice(0, 4).map((ing) => (
            <li key={ing} className="glass rounded-full px-3.5 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.14em]"><Tx>{ing}</Tx></li>
          ))}
        </ul>
        <div data-info className="mt-5 flex flex-wrap items-center gap-3 md:mt-8">
          <Link href={`/drinks/${info.slug}`} className="btn btn-solid max-md:h-12 max-md:px-5">
            <Tx>{content.cta_primary ?? "Customize"}</Tx>
            <Arrow />
          </Link>
          <span className="display ml-auto text-4xl tabular-nums md:hidden">{money(price)}</span>
        </div>
      </div>

      {/* RIGHT: size + add to bag */}
      <div className="absolute right-10 top-1/2 z-10 hidden w-[15.5rem] -translate-y-1/2 md:block xl:right-16">
        <div className="glass rounded-[1.75rem] p-5" style={{ background: "color-mix(in oklab, var(--u-surface) 58%, transparent)" }}>
          <p className="eyebrow text-[var(--u-text)]/70"><T k="product.price" /></p>
          <p className="display mt-1 text-6xl tabular-nums" aria-live="polite">{money(price)}</p>
          {sizeGroup && (
            <fieldset className="mt-5">
              <legend className="eyebrow mb-2.5 text-[var(--u-text)]/70"><T k="product.size" /></legend>
              <div className="grid grid-cols-3 gap-2">
                {sizeGroup.options.map((o) => {
                  const on = o.id === chosenSize;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSizeByProduct((s) => ({ ...s, [info.id]: o.id }))}
                      aria-pressed={on}
                      disabled={!o.available}
                      className={`flex flex-col items-center rounded-2xl py-2.5 transition-all duration-300 ${on ? "bg-[var(--u-text)] text-[var(--u-primary)] shadow-lg" : "ring-1 ring-[var(--u-text)]/25 hover:ring-[var(--u-text)]/60"}`}
                    >
                      <span className="display text-2xl">{tx(o.name).charAt(0)}</span>
                      <span className="text-[0.62rem] font-semibold opacity-75">{String(o.meta.oz ?? "")} oz</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
          <button
            type="button"
            disabled={!info.available}
            onClick={() => addToCart(lineFromSelection(info, sel))}
            className="btn btn-solid mt-5 w-full"
          >
            <T k={info.available ? "product.add" : "product.soldOut"} />
          </button>
          <Link href={`/drinks/${info.slug}`} className="mt-3 block text-center text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[var(--u-text)]/75 underline-offset-4 hover:underline">
            <T k="hero.customizeMore" />
          </Link>
        </div>
      </div>

      {/* BOTTOM: universe selector */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-5 md:px-10 md:pb-7 xl:px-16">
        <div className="flex items-center justify-between gap-4">
          <p className="eyebrow hidden items-center gap-3 text-[var(--u-text)]/70 lg:flex">
            <span className="inline-block h-5 w-8 animate-[nudge_2.4s_ease-in-out_infinite]"><DragIcon /></span>
            <Tx>{content.hint ?? "Drag or swipe to explore"}</Tx>
          </p>
          <div className="flex min-w-0 flex-1 items-center justify-center gap-2 md:gap-4 lg:flex-none">
            <NavArrow dir={-1} onClick={() => go(current.current - 1, -1)} />
            <div className="no-scrollbar flex min-w-0 items-center gap-2 overflow-x-auto px-1 py-2 md:gap-3" role="tablist" aria-label={t("hero.choose")}>
              {universes.map((u, i) => (
                <button
                  key={u.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`${u.name}${i === index ? ` (${t("hero.current")})` : ""}`}
                  onClick={() => go(i)}
                  className={`relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full transition-all duration-500 ease-[var(--ease-expo)] md:h-[3.6rem] md:w-[3.6rem] max-sm:h-11 max-sm:w-11 ${i === index ? "scale-110 ring-2 ring-[var(--u-text)] ring-offset-2 ring-offset-transparent" : "opacity-70 ring-1 ring-[var(--u-text)]/30 hover:opacity-100"}`}
                  style={{ background: `radial-gradient(circle at 50% 35%, ${u.theme.colors.secondary}, ${u.theme.colors.primary})` }}
                >
                  {u.image && <Image src={u.image} alt="" width={64} height={80} className="h-[120%] w-auto translate-y-[14%] object-contain" />}
                </button>
              ))}
            </div>
            <NavArrow dir={1} onClick={() => go(current.current + 1, 1)} />
          </div>
          <div className="hidden items-center gap-3 lg:flex" aria-hidden="true">
            <span className="display text-2xl tabular-nums">{pad(index + 1)}</span>
            <span className="relative h-[2px] w-24 overflow-hidden rounded bg-[var(--u-text)]/25">
              <span className="absolute inset-y-0 left-0 bg-[var(--u-text)] transition-[width] duration-700 ease-[var(--ease-expo)]" style={{ width: `${((index + 1) / total) * 100}%` }} />
            </span>
            <span className="display text-2xl tabular-nums opacity-60">{pad(total)}</span>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{t("hero.showing", { name: active.name, n: index + 1, total })}</p>
    </section>
  );
}

type StageProps = { product: Product; particles: PlacedParticle[]; priority: boolean; hidden: boolean; initiallyVisible: boolean; ref: (el: HTMLDivElement | null) => void };

function Stage({ product, particles, priority, hidden, initiallyVisible, ref }: StageProps) {
  const { theme } = product;
  const { tx } = useT();
  const letters = theme.word.split("");
  const wordSize = Math.min(94 / (letters.length * 0.6), 33);
  const layer = (l: PlacedParticle["layer"]) => particles.filter((p) => p.layer === l);

  return (
    <div
      ref={ref}
      aria-hidden={hidden}
      data-active={!hidden}
      className="hero-stage absolute inset-0 overflow-clip"
      style={{ ...themeStyle(theme), visibility: initiallyVisible ? "visible" : "hidden" } as React.CSSProperties}
    >
      <div data-bg className="grain absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(115% 85% at 50% 42%, ${theme.colors.secondary} 0%, ${theme.colors.primary} 52%, ${theme.colors.surface} 100%)` }}>
        {theme.background && (
          <Image src={theme.background} alt="" fill priority={priority} sizes="100vw" className="scale-110 object-cover opacity-20 md:opacity-45 md:mix-blend-soft-light md:blur-[2px]" />
        )}
        {/* Glow as a gradient, not a blur filter: same look, no per-frame blur when the stage animates. */}
        <div className="absolute left-1/2 top-[46%] h-[110vmin] w-[110vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50" style={{ background: `radial-gradient(closest-side, ${theme.colors.accent}, color-mix(in srgb, ${theme.colors.accent} 45%, transparent) 45%, transparent)` }} />
      </div>

      <ParticleLayer items={layer("back")} depth={DEPTH.back} />

      <div className="pointer-events-none absolute inset-x-0 top-[46%] flex -translate-y-1/2 justify-center max-md:top-[31%] max-md:scale-[1.35]" aria-hidden="true">
        <div data-depth={DEPTH.word} className="display flex overflow-hidden whitespace-nowrap leading-[0.8]" style={{ fontSize: `min(${wordSize}vw, 52vh)`, color: `color-mix(in oklab, ${theme.colors.accent} 22%, transparent)` }}>
          {letters.map((ch, i) => (
            <span key={i} data-letter className="inline-block md:[text-shadow:0_30px_80px_rgb(0_0_0/0.12)]">{ch}</span>
          ))}
        </div>
      </div>

      {product.image && (
        <div className="pointer-events-none absolute left-1/2 top-[50%] aspect-[895/1120] h-[min(76vh,46vw)] -translate-x-1/2 -translate-y-1/2 max-md:top-[36%] max-md:h-[54svh]">
          <div data-depth={DEPTH.cup} className="h-full">
          <div data-cup-move className="relative h-full will-change-transform">
            <div className="absolute -bottom-[2%] left-1/2 h-[6%] w-[46%] -translate-x-1/2">
              <div data-cup-shadow aria-hidden="true" className="hero-float-shadow h-full w-full rounded-[50%]" style={{ background: "radial-gradient(closest-side, rgb(0 0 0 / 0.4), transparent)" }} />
            </div>
            <div data-cup-float className="hero-float-cup h-full">
              <div data-cup-tilt className="h-full">
                <Image
                  src={product.image}
                  alt={`${product.name} — ${tx(product.subtitle)}`}
                  width={895}
                  height={1120}
                  priority={priority}
                  sizes="(max-width: 768px) 80vw, 50vw"
                  className="h-full w-full object-contain drop-shadow-[0_40px_50px_rgba(0,0,0,0.35)]"
                />
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      <ParticleLayer items={layer("mid")} depth={DEPTH.mid} />
      <ParticleLayer items={layer("front")} depth={DEPTH.front} />
    </div>
  );
}

function ParticleLayer({ items, depth }: { items: PlacedParticle[]; depth: number }) {
  if (items.length === 0) return null;
  return (
    <div data-depth={depth} className="particles-in pointer-events-none absolute inset-0" aria-hidden="true">
      {items.map((p, i) => (
        <div
          key={p.id}
          data-p-move
          data-x={p.x}
          data-y={p.y}
          className="absolute"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: `calc(${p.size} * var(--p-unit, 1vmin))` }}
        >
          <div className="-translate-x-1/2 -translate-y-1/2">
          <div
            data-p-float
            data-v={i % 3}
            className="hero-float-p"
            style={{ rotate: `${p.rotate}deg`, filter: p.blur ? `blur(${p.blur}px)` : undefined, opacity: p.opacity, animationDuration: `${p.duration}s`, animationDelay: `-${p.delay}s` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt="" draggable={false} decoding="async" className="h-auto w-full md:drop-shadow-[0_18px_24px_rgba(0,0,0,0.25)]" />
          </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function NavArrow({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  const { t } = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t(dir > 0 ? "hero.next" : "hero.prev")}
      className="glass grid h-12 w-12 shrink-0 place-items-center rounded-full transition-transform duration-300 hover:scale-105 active:scale-95 max-sm:hidden md:h-14 md:w-14"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: dir < 0 ? "scaleX(-1)" : undefined }} aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DragIcon() {
  return (
    <svg viewBox="0 0 32 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 10h24M8 6l-4 4 4 4M24 6l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
