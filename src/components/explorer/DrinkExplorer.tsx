"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { Product } from "@/lib/catalog/types";
import { defaultSelection, unitPrice } from "@/lib/pricing";
import { lineFromSelection } from "@/lib/cart/fromProduct";
import { useCart } from "@/lib/cart/store";
import { useMoney } from "@/components/site/StoreProvider";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { T, Tx } from "@/components/i18n/T";
import { useT } from "@/lib/i18n/client";

type Content = { eyebrow?: string; title?: string; title_accent?: string; body?: string };

export function DrinkExplorer({ products, content }: { products: Product[]; content: Content }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const money = useMoney();
  const add = useCart((s) => s.add);
  const { t } = useT();

  // Reveal on scroll. IntersectionObserver instead of ScrollTrigger: once registered, ScrollTrigger
  // keeps a requestAnimationFrame loop running forever, which costs every phone a main-thread frame.
  useEffect(() => {
    const section = sectionRef.current;
    if (reduced || !section) return;
    const ctx = gsap.context(() => {}, section);
    const reveal = (trigger: Element | null, targets: string, from: gsap.TweenVars, to: gsap.TweenVars) => {
      if (!trigger) return null;
      const els = section.querySelectorAll(targets);
      ctx.add(() => gsap.set(els, from));
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        ctx.add(() => gsap.to(els, to));
      }, { rootMargin: "0px 0px -15% 0px" });
      io.observe(trigger);
      return io;
    };
    const ios = [
      reveal(section.querySelector("[data-ex-head]"), "[data-ex-head] > *", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: "expo.out", stagger: 0.08 }),
      reveal(trackRef.current, "[data-ex-card]", { y: 80, autoAlpha: 0, rotation: 2 }, { y: 0, autoAlpha: 1, rotation: 0, duration: 1.2, ease: "expo.out", stagger: 0.08 }),
    ];
    return () => { ios.forEach((io) => io?.disconnect()); ctx.revert(); };
  }, [reduced]);

  // Phones: once the cards come into view, nudge the row so it is obvious it slides.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || reduced || window.innerWidth >= 768) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      if (track.scrollLeft > 0) return;
      setTimeout(() => {
        track.style.scrollSnapType = "none";
        const back = () => { track.scrollTo({ left: 0, behavior: "smooth" }); setTimeout(() => { track.style.scrollSnapType = ""; }, 500); };
        track.scrollTo({ left: 72, behavior: "smooth" });
        setTimeout(back, 520);
      }, 450);
    }, { threshold: 0.6 });
    io.observe(track);
    return () => io.disconnect();
  }, [reduced]);

  // Progress indicator + mouse drag-to-scroll.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    // Progress bar: written straight to the DOM once per frame. Setting React state here
    // re-rendered every card on every scroll event, which made swiping stutter on phones.
    let raf = 0;
    const paint = () => {
      raf = 0;
      const p = track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth);
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0.12, Math.min(1, p))})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    track.addEventListener("scroll", onScroll, { passive: true });
    let down = false, startX = 0, startLeft = 0, moved = false;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || (e.target as HTMLElement).closest("button")) return;
      down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
      track.style.scrollSnapType = "none";
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) moved = true;
      track.scrollLeft = startLeft - dx;
    };
    const onUp = () => { if (!down) return; down = false; track.style.scrollSnapType = ""; };
    const onClick = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    track.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    track.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(raf);
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      track.removeEventListener("click", onClick, true);
    };
  }, []);

  const scrollBy = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-ex-card]");
    track.scrollBy({ left: dir * ((card?.offsetWidth ?? 400) + 24), behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <section id="explorer" ref={sectionRef} className="relative scroll-mt-20 overflow-hidden bg-cream py-24 md:py-36" aria-labelledby="explorer-title">
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div data-ex-head className="grid items-end gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="eyebrow text-forest-600"><Tx>{content.eyebrow ?? "Drink explorer"}</Tx></p>
            <h2 id="explorer-title" className="mt-4 text-[clamp(3.2rem,9vw,8.5rem)] leading-[0.85]">
              <span className="display block"><Tx>{content.title ?? "Six universes."}</Tx></span>
              <span className="serif-accent block text-forest-600"><Tx>{content.title_accent ?? "One sip away."}</Tx></span>
            </h2>
          </div>
          <div className="md:pb-4">
            <p className="max-w-md text-lg leading-relaxed text-ink/70"><Tx>{content.body}</Tx></p>
            <div className="mt-8 hidden items-center gap-4 md:flex">
              <button type="button" onClick={() => scrollBy(-1)} aria-label={t("explorer.left")} className="grid h-14 w-14 place-items-center rounded-full ring-1 ring-ink/20 transition hover:bg-ink hover:text-cream">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="-scale-x-100"><path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <button type="button" onClick={() => scrollBy(1)} aria-label={t("explorer.right")} className="grid h-14 w-14 place-items-center rounded-full ring-1 ring-ink/20 transition hover:bg-ink hover:text-cream">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <div className="relative ml-2 h-[2px] flex-1 overflow-hidden rounded bg-ink/10" aria-hidden="true">
                <div ref={barRef} className="absolute inset-0 origin-left bg-ink transition-transform duration-300" style={{ transform: "scaleX(0.12)" }} />
              </div>
            </div>
          </div>
        </div>
        <p className="mt-6 flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-forest-600 md:hidden" aria-hidden="true">
          <T k="explorer.swipe" />
          <span className="swipe-hint"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        </p>
      </div>

      <ul
        ref={trackRef}
        className="no-scrollbar mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-5 pb-6 md:gap-6 md:mt-20 md:cursor-grab md:px-10 md:active:cursor-grabbing"
        style={{ scrollPaddingInline: "clamp(1.25rem, 2.5vw, 2.5rem)" }}
        aria-label={t("explorer.list")}
      >
        {products.map((p, i) => (
          <ExplorerCard key={p.id} product={p} index={i} price={money(unitPrice(p, defaultSelection(p)))} onAdd={() => add(lineFromSelection(p, defaultSelection(p)))} />
        ))}
        <li aria-hidden="true" className="w-1 shrink-0" />
      </ul>
    </section>
  );
}

function ExplorerCard({ product: p, index, price, onAdd }: { product: Product; index: number; price: string; onAdd: () => void }) {
  const cardRef = useRef<HTMLLIElement>(null);
  const c = p.theme.colors;
  const comingSoon = !p.image;
  const { tx } = useT();

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(cardRef.current.querySelector("[data-ex-cup]"), { x: nx * 18, y: ny * 12, rotation: nx * 4, duration: 0.8, ease: "power3.out" });
    gsap.to(cardRef.current.querySelector("[data-ex-word]"), { x: -nx * 24, duration: 0.8, ease: "power3.out" });
  };
  const onLeave = () => {
    if (!cardRef.current) return;
    gsap.to(cardRef.current.querySelectorAll("[data-ex-cup], [data-ex-word]"), { x: 0, y: 0, rotation: 0, duration: 1, ease: "elastic.out(1, 0.7)" });
  };

  return (
    <li
      ref={cardRef}
      data-ex-card
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="group relative flex h-[min(74svh,40rem)] w-[min(84vw,30rem)] shrink-0 snap-start flex-col overflow-hidden rounded-[1.75rem] md:h-[min(82vh,44rem)] md:rounded-[2rem]"
      style={{ background: `radial-gradient(120% 80% at 50% 30%, ${c.secondary}, ${c.primary} 60%, ${c.surface})`, color: c.text }}
    >
      <div className="grain pointer-events-none absolute inset-0" />
      <div data-ex-word aria-hidden="true" className="display pointer-events-none absolute inset-x-0 top-[13%] text-center leading-none" style={{ color: `color-mix(in srgb, ${c.accent} 62%, transparent)`, fontSize: `min(${Math.min(12, 46 / p.theme.word.length)}rem, ${Math.min(30, 128 / p.theme.word.length)}vw)` }}>
        {p.theme.word}
      </div>
      <div className="relative z-10 flex items-start justify-between p-6 md:p-7">
        <span className="display text-3xl tabular-nums opacity-80">{String(index + 1).padStart(2, "0")}</span>
        {comingSoon ? (
          <span className="glass rounded-full px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.2em]"><T k="product.comingSoon" /></span>
        ) : (
          <span className="glass rounded-full px-3 py-1.5 text-sm font-bold tabular-nums">{price}</span>
        )}
      </div>
      <div className="relative flex-1">
        {p.image ? (
          <div data-ex-cup className="absolute inset-x-0 bottom-0 top-[4%] transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-[1.04]">
            <Image src={p.image} alt={`${p.name}, ${tx(p.subtitle)}`} fill sizes="(max-width: 768px) 86vw, 30rem" className="object-contain md:drop-shadow-[0_30px_40px_rgba(0,0,0,0.35)]" />
          </div>
        ) : (
          <div className="absolute inset-0 grid place-items-center px-10 text-center">
            <p className="serif-accent text-3xl leading-tight opacity-90"><T k="explorer.pouring" /></p>
          </div>
        )}
      </div>
      <div className="relative z-10 p-6 pt-2 md:p-7 md:pt-2">
        <p className="eyebrow opacity-75"><Tx>{p.subtitle}</Tx></p>
        <h3 className="display mt-1.5 text-4xl md:text-6xl">{p.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed opacity-80"><Tx>{p.description}</Tx></p>
        <div className="mt-5 flex gap-2.5">
          <Link href={`/drinks/${p.slug}`} className="btn btn-ghost h-12 flex-1 px-3 text-[0.66rem] tracking-[0.1em] sm:px-4 sm:text-[0.72rem]" style={{ color: c.text }}>
            <T k="product.customize" />
          </Link>
          {!comingSoon && (
            <button type="button" onClick={onAdd} disabled={!p.available} className="btn h-12 flex-1 px-3 text-[0.66rem] tracking-[0.1em] sm:px-4 sm:text-[0.72rem]" style={{ background: c.text, color: c.primary }}>
              <T k={p.available ? "product.add" : "product.soldOut"} />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
