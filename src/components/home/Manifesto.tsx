import Image from "next/image";
import Link from "next/link";
import type { Product, Promotion } from "@/lib/catalog/types";

type Content = { title?: string; accent?: string; body?: string; stats?: { value: string; label: string }[] };

export function Manifesto({ content, products, promotion }: { content: Content; products: Product[]; promotion?: Promotion }) {
  const strip = products.filter((p) => p.image).slice(0, 6);
  return (
    <section className="relative overflow-hidden bg-forest py-24 text-cream md:py-36" aria-labelledby="manifesto-title">
      <div className="mx-auto grid max-w-[1600px] gap-16 px-5 md:grid-cols-2 md:px-10">
        <div>
          <p className="eyebrow text-nectar">The NECTAR way</p>
          <h2 id="manifesto-title" className="mt-5 text-[clamp(3rem,7vw,6.5rem)] leading-[0.88]">
            <span className="display block">{content.title}</span>
            <span className="serif-accent block text-nectar">{content.accent}</span>
          </h2>
          <p className="mt-8 max-w-lg text-lg leading-relaxed text-cream/70">{content.body}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/menu" className="btn bg-cream text-forest hover:-translate-y-0.5">See the full menu</Link>
            <Link href="/story" className="btn text-cream ring-1 ring-cream/30 hover:ring-cream">Our story</Link>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-12">
          <dl className="grid grid-cols-3 gap-4 border-t border-cream/15 pt-8">
            {(content.stats ?? []).map((s) => (
              <div key={s.label}>
                <dt className="order-2 mt-2 text-xs uppercase tracking-[0.16em] text-cream/55">{s.label}</dt>
                <dd className="display text-[clamp(2.6rem,5vw,4.5rem)] text-cream">{s.value}</dd>
              </div>
            ))}
          </dl>
          {promotion && (
            <div className="relative overflow-hidden rounded-[2rem] bg-cream/[0.06] p-8 ring-1 ring-cream/10">
              <p className="eyebrow text-nectar">Now pouring</p>
              <p className="display mt-3 text-5xl">{promotion.title}</p>
              {promotion.body && <p className="mt-3 max-w-sm text-cream/70">{promotion.body}</p>}
              {promotion.ctaHref && promotion.ctaLabel && (
                <Link href={promotion.ctaHref} className="btn mt-6 bg-nectar text-ink hover:-translate-y-0.5">{promotion.ctaLabel}</Link>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="mt-20 flex justify-center overflow-hidden px-5 py-6" aria-hidden="true">
        {strip.map((p, i) => (
          <div key={p.id} className="relative -mx-5 h-36 w-24 shrink-0 sm:-mx-3 sm:h-44 sm:w-32 md:-mx-6 md:h-72 md:w-56" style={{ transform: `translateY(${i % 2 ? 18 : 0}px) rotate(${(i - 2.5) * 3}deg)` }}>
            <Image src={p.image!} alt="" fill sizes="(max-width: 768px) 128px, 224px" className="object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.45)]" />
          </div>
        ))}
      </div>
    </section>
  );
}
