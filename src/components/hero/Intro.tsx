"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Drop } from "@/components/brand/Logo";

const KEY = "nectar-intro-seen";
const PARTICLES = [
  "/assets/particles/tea-leaf.webp",
  "/assets/particles/strawberry.webp",
  "/assets/particles/coffee-bean.webp",
  "/assets/particles/blueberry.webp",
  "/assets/particles/mango-slice.webp",
  "/assets/particles/lavender.webp",
];

/**
 * ~2 s cinematic opening: forest green → logo → tagline → drifting ingredients →
 * circular mask reveals the first universe underneath. Plays once per session.
 */
export function Intro({ tagline }: { tagline: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = document.documentElement.dataset.intro === "seen";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduced) return; // hidden by CSS (html[data-intro=seen] / reduced motion)
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    document.body.style.overflow = "hidden";

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "expo.out" },
        onComplete: () => { document.body.style.overflow = ""; document.documentElement.dataset.intro = "seen"; setDone(true); },
      });
      tl.from("[data-i-drop]", { scale: 0, rotation: -30, duration: 0.6 }, 0.05)
        .from("[data-i-letter]", { yPercent: 110, duration: 0.7, stagger: 0.04 }, 0.12)
        .from("[data-i-tag]", { autoAlpha: 0, y: 12, letterSpacing: "0.6em", duration: 0.7 }, 0.45)
        .fromTo("[data-i-p]", { x: (i) => (i % 2 ? 1 : -1) * window.innerWidth * 0.6, autoAlpha: 0, rotation: () => gsap.utils.random(-90, 90) },
          { x: (i) => (i % 2 ? -1 : 1) * window.innerWidth * 0.15, autoAlpha: 1, rotation: 0, duration: 1.2, ease: "power2.out", stagger: 0.04 }, 0.3)
        .to("[data-i-content]", { scale: 1.08, autoAlpha: 0, duration: 0.45, ease: "power2.in" }, 1.45)
        .to("[data-i-p]", { autoAlpha: 0, scale: 1.6, duration: 0.45, ease: "power2.in" }, 1.45)
        .fromTo(el, { clipPath: "circle(150% at 50% 50%)" }, { clipPath: "circle(0% at 50% 48%)", duration: 0.65, ease: "power3.inOut" }, 1.55);
    }, el);
    const skip = () => ctx.revert();
    return () => { skip(); document.body.style.overflow = ""; };
  }, []);

  const skip = () => {
    document.body.style.overflow = "";
    document.documentElement.dataset.intro = "seen";
    setDone(true);
  };

  if (done) return null;
  return (
      <div ref={ref} data-intro-overlay className="fixed inset-0 z-[80] grid place-items-center overflow-hidden bg-forest text-cream" role="presentation">
        {PARTICLES.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} data-i-p src={src} alt="" className="absolute w-[9vmin] opacity-0" style={{ top: `${18 + i * 12}%`, left: "50%", filter: i % 3 === 0 ? "blur(2px)" : undefined }} />
        ))}
        <div data-i-content className="relative flex flex-col items-center">
          <div className="flex items-center gap-[0.25em] text-[clamp(4rem,14vw,11rem)] leading-none">
            <span data-i-drop className="inline-block text-nectar"><Drop className="h-[0.85em] w-auto" /></span>
            <span className="display flex overflow-hidden tracking-[0.04em]">
              {"NECTAR".split("").map((c, i) => <span key={i} data-i-letter className="inline-block">{c}</span>)}
            </span>
          </div>
          <p data-i-tag className="eyebrow mt-6 text-center text-[0.7rem] text-cream/80 md:text-sm">{tagline}</p>
        </div>
        <button type="button" onClick={skip} className="eyebrow absolute bottom-8 right-8 rounded-full px-4 py-2 text-cream/70 ring-1 ring-cream/25 transition hover:text-cream hover:ring-cream/60">
          Skip intro
        </button>
      </div>
  );
}
