"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Drop } from "@/components/brand/Logo";
import { T, Tx } from "@/components/i18n/T";

const KEY = "nectar-intro-seen";
/** Transparent ingredient particles from the library, bursting out of the splash. */
const PARTICLES = ["/assets/intro/particles/p00.webp", "/assets/intro/particles/p01.webp", "/assets/intro/particles/p02.webp", "/assets/intro/particles/p03.webp", "/assets/intro/particles/p04.webp", "/assets/intro/particles/p05.webp", "/assets/intro/particles/p06.webp", "/assets/intro/particles/p07.webp", "/assets/intro/particles/p08.webp", "/assets/intro/particles/p09.webp", "/assets/intro/particles/p10.webp", "/assets/intro/particles/p11.webp", "/assets/intro/particles/p12.webp", "/assets/intro/particles/p13.webp", "/assets/intro/particles/p14.webp", "/assets/intro/particles/p15.webp", "/assets/intro/particles/p16.webp", "/assets/intro/particles/p17.webp", "/assets/intro/particles/p18.webp", "/assets/intro/particles/p19.webp", "/assets/intro/particles/p20.webp", "/assets/intro/particles/p21.webp", "/assets/intro/particles/p22.webp", "/assets/intro/particles/p23.webp", "/assets/intro/particles/p24.webp", "/assets/intro/particles/p25.webp", "/assets/intro/particles/p26.webp", "/assets/intro/particles/p27.webp", "/assets/intro/particles/p28.webp", "/assets/intro/particles/p29.webp", "/assets/intro/particles/p30.webp", "/assets/intro/particles/p31.webp", "/assets/intro/particles/p32.webp", "/assets/intro/particles/p33.webp", "/assets/intro/particles/p34.webp", "/assets/intro/particles/p35.webp", "/assets/intro/particles/p36.webp", "/assets/intro/particles/p37.webp", "/assets/intro/particles/p38.webp", "/assets/intro/particles/p39.webp", "/assets/intro/particles/p40.webp", "/assets/intro/particles/p41.webp", "/assets/intro/particles/p42.webp", "/assets/intro/particles/p43.webp", "/assets/intro/particles/p44.webp", "/assets/intro/particles/p45.webp"];

/**
 * ~2 s opening, built in layers:
 * 1. lime stage with a faded NECTAR word (CSS, no image weight)
 * 2. a transparent milk splash sweeps in across the stage
 * 3. ingredient particles burst out from the centre
 * 4. the yellow drop and wordmark land in the middle
 * 5. the stage opens in a circle to reveal the first universe
 * Plays once per session. Reduced-motion visitors never see it (see globals.css).
 */
export function Intro({ tagline }: { tagline: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = document.documentElement.dataset.intro === "seen";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduced) return;
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    document.body.style.overflow = "hidden";
    let cancelled = false;

    const ctx = gsap.context(() => {
      const w = window.innerWidth;
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "expo.out" },
        onComplete: () => { document.body.style.overflow = ""; document.documentElement.dataset.intro = "seen"; setDone(true); },
      });
      tl.fromTo("[data-i-word]", { scale: 1.12, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.1, ease: "power3.out" }, 0)
        .fromTo("[data-i-splash]", { xPercent: -35, yPercent: 6, rotation: -7, scale: 1.08, autoAlpha: 0 },
          { xPercent: 0, yPercent: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 1.05, ease: "power3.out" }, 0.08)
        .fromTo("[data-i-p]", { x: 0, y: 0, scale: 0.2, autoAlpha: 0, rotation: 0 },
          {
            x: () => gsap.utils.random(-0.42, 0.42) * w,
            y: () => gsap.utils.random(-0.36, 0.36) * window.innerHeight,
            rotation: () => gsap.utils.random(-200, 200),
            scale: () => gsap.utils.random(0.7, 1.15),
            autoAlpha: 1, duration: 0.9, ease: "power3.out", stagger: { each: 0.025, from: "center" },
          }, 0.45)
        .fromTo("[data-i-drop]", { scale: 0, rotation: -40, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.7, ease: "back.out(1.6)" }, 0.8)
        .fromTo("[data-i-letter]", { yPercent: 115, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, stagger: 0.035 }, 0.9)
        .fromTo("[data-i-tag]", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.5 }, 1.25)
        .to("[data-i-p]", { autoAlpha: 0, scale: 0.4, duration: 0.28, ease: "power2.in", stagger: { each: 0.01, from: "random" } }, 1.36)
        .to("[data-i-content]", { scale: 1.06, autoAlpha: 0, duration: 0.32, ease: "power2.in" }, 1.46)
        .to("[data-i-splash]", { autoAlpha: 0, xPercent: 20, duration: 0.32, ease: "power2.in" }, 1.46)
        .fromTo(el, { clipPath: "circle(150% at 50% 50%)" }, { clipPath: "circle(0% at 50% 48%)", duration: 0.5, ease: "power3.inOut" }, 1.55);
      // Start once the splash is decoded (at most 600 ms), so it never pops in half-loaded on a slow phone.
      const splash = el.querySelector<HTMLImageElement>("[data-i-splash]");
      Promise.race([splash?.decode().catch(() => {}), new Promise((r) => setTimeout(r, 600))]).then(() => { if (!cancelled) tl.play(); });
    }, el);
    return () => { cancelled = true; ctx.revert(); document.body.style.overflow = ""; };
  }, []);

  const skip = () => {
    document.body.style.overflow = "";
    document.documentElement.dataset.intro = "seen";
    setDone(true);
  };

  if (done) return null;
  return (
    <div
      ref={ref}
      data-intro-overlay
      className="fixed inset-0 z-[80] grid place-items-center overflow-hidden text-ink"
      style={{ background: "radial-gradient(120% 90% at 60% 35%, #e4f0b8 0%, #cfe38e 48%, #b3d46a 100%)" }}
      role="presentation"
    >
      {/* 1. Faded wordmark behind the splash */}
      <div data-i-word aria-hidden="true" className="display pointer-events-none absolute inset-x-0 top-[34%] whitespace-nowrap text-center text-[clamp(6rem,26vw,22rem)] leading-none text-white/30">
        NECTAR
      </div>

      {/* 2. Transparent milk splash */}
      { }
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <img data-i-splash src="/assets/intro/milk-splash.webp" alt="" decoding="async" className="w-[min(150vw,1100px)] opacity-0 will-change-transform" />
      </div>

      {/* 3. Ingredient burst (half the particles and no shadows on phones, to keep it at full frame rate) */}
      {PARTICLES.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} data-i-p src={src} alt="" decoding="async" className={`pointer-events-none absolute left-1/2 top-1/2 w-[var(--pw)] -translate-x-1/2 -translate-y-1/2 opacity-0 will-change-transform md:drop-shadow-[0_6px_10px_rgb(29_33_24/0.18)] ${i % 2 ? "max-md:hidden" : ""}`} style={{ ["--pw" as string]: `${5 + ((i * 37) % 11)}vmin` }} />
      ))}

      {/* 4. Logo and tagline */}
      <div data-i-content className="relative flex flex-col items-center">
        <div className="flex items-center gap-[0.22em] text-[clamp(3.75rem,12vw,10rem)] leading-none">
          <span data-i-drop className="inline-block text-[#f2c95c] opacity-0 drop-shadow-[0_8px_18px_rgb(29_33_24/0.35)]"><Drop className="h-[0.9em] w-auto" /></span>
          <span className="display flex overflow-hidden tracking-[0.05em] text-[#5a7a33]">
            {"NECTAR".split("").map((c) => <span key={c} data-i-letter className="inline-block">{c}</span>)}
          </span>
        </div>
        <p data-i-tag className="eyebrow mt-6 text-center text-[0.7rem] text-ink/75 opacity-0 md:text-sm"><Tx>{tagline}</Tx></p>
      </div>

      <button
        type="button"
        onClick={skip}
        className="eyebrow absolute bottom-8 right-8 rounded-full bg-ink/10 px-4 py-2 text-ink/75 ring-1 ring-ink/25 transition hover:bg-ink/15 hover:text-ink hover:ring-ink/50"
      >
        <T k="intro.skip" />
      </button>
    </div>
  );
}
