import Image from "next/image";
import Link from "next/link";
import type { Product, Promotion } from "@/lib/catalog/types";
import { T, Tx } from "@/components/i18n/T";

// Stats were removed on purpose: figures like "100%" or "4 min" had nothing to back them.
type Content = { title?: string; accent?: string; body?: string };

export function Manifesto({ content, products, promotion }: { content: Content; products: Product[]; promotion?: Promotion }) {
  const strip = products.filter((p) => p.image).slice(0, 6);
  return (
    <section className="relative overflow-hidden bg-sage py-24 text-ink md:py-36" aria-labelledby="manifesto-title">
      <div className="mx-auto grid max-w-[1600px] gap-16 px-5 md:grid-cols-2 md:px-10">
        <div>
          <p className="eyebrow text-forest-600"><T k="manifesto.eyebrow" /></p>
          <h2 id="manifesto-title" className="mt-5 text-[clamp(3rem,7vw,6.5rem)] leading-[0.88]">
            <span className="display block"><Tx>{content.title}</Tx></span>
            <span className="serif-accent block text-forest-600"><Tx>{content.accent}</Tx></span>
          </h2>
          <p className="mt-8 max-w-lg text-lg leading-relaxed text-ink/70"><Tx>{content.body}</Tx></p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/menu" className="btn bg-cream text-forest hover:-translate-y-0.5"><T k="manifesto.menu" /></Link>
            <Link href="/story" className="btn text-ink ring-1 ring-ink/30 hover:ring-ink"><T k="manifesto.story" /></Link>
          </div>
        </div>
        <div className="flex flex-col justify-end gap-12">
          {promotion && (
            <div className="relative overflow-hidden rounded-[2rem] bg-ivory/60 p-6 ring-1 ring-ink/10 md:p-8">
              <p className="eyebrow text-forest-600"><T k="manifesto.now" /></p>
              <p className="display mt-3 text-4xl md:text-5xl"><Tx>{promotion.title}</Tx></p>
              {promotion.body && <p className="mt-3 max-w-sm text-ink/70"><Tx>{promotion.body}</Tx></p>}
              {promotion.ctaHref && promotion.ctaLabel && (
                <Link href={promotion.ctaHref} className="btn mt-6 bg-nectar text-ink hover:-translate-y-0.5"><Tx>{promotion.ctaLabel}</Tx></Link>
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
