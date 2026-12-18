import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Customizer } from "@/components/customizer/Customizer";
import { NavTone } from "@/components/site/NavTone";
import { getCatalog, getProduct, getSettings } from "@/lib/catalog/queries";
import { SITE_URL } from "@/lib/env";
import { T, Tx } from "@/components/i18n/T";

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/drinks/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Drink not found" };
  return {
    title: `${p.name} — ${p.subtitle ?? "NECTAR"}`,
    description: p.description,
    alternates: { canonical: `/drinks/${p.slug}` },
    openGraph: { title: `${p.name} · NECTAR`, description: p.description, images: p.image ? [{ url: p.image, width: 895, height: 1120, alt: p.name }] : undefined },
  };
}

export default async function DrinkPage({ params }: PageProps<"/drinks/[slug]">) {
  const { slug } = await params;
  const [product, catalog, settings] = await Promise.all([getProduct(slug), getCatalog(), getSettings()]);
  if (!product) notFound();
  const c = product.theme.colors;
  const related = catalog.products.filter((p) => p.id !== product.id && p.image).slice(0, 3);
  const particles = Array.from(new Map(product.theme.particles.map((p) => [p.src, p])).values()).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.image ? `${SITE_URL}${product.image}` : undefined,
    brand: { "@type": "Brand", name: "NECTAR" },
    offers: { "@type": "Offer", price: product.basePrice.toFixed(2), priceCurrency: settings.currency, availability: product.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${SITE_URL}/drinks/${product.slug}` },
  };

  return (
    <>
      <NavTone fg={c.text} bg={c.primary} />
      <Customizer product={product} />

      <section id="universe" className="relative overflow-hidden py-24 md:py-36" style={{ background: c.surface, color: c.text }} aria-labelledby="universe-title">
        <div aria-hidden="true" className="display pointer-events-none absolute -left-[2vw] top-10 whitespace-nowrap text-[26vw] leading-none opacity-[0.06]">{product.theme.word}</div>
        <div className="relative mx-auto grid max-w-[1600px] gap-14 px-5 md:grid-cols-2 md:px-10">
          <div>
            <p className="eyebrow opacity-70"><T k="drink.inside" /></p>
            <h2 id="universe-title" className="mt-4 text-[clamp(3rem,7vw,6rem)] leading-[0.88]">
              <span className="display block">{product.headline ? <Tx>{product.headline}</Tx> : product.name}</span>
            </h2>
            <p className="mt-8 max-w-lg text-lg leading-relaxed opacity-80"><Tx>{product.longDescription ?? product.description}</Tx></p>
            {product.calories && <p className="eyebrow mt-8 opacity-60">≈ {product.calories} kcal · <T k="drink.medium" /></p>}
          </div>
          <div>
            <p className="eyebrow opacity-70"><T k="drink.goesIn" /></p>
            <ul className="mt-5 grid grid-cols-2 gap-3">
              {product.ingredients.map((ing, i) => (
                <li key={ing} className="flex items-center gap-3 rounded-2xl px-4 py-4" style={{ background: `color-mix(in oklab, ${c.text} 7%, transparent)` }}>
                  {particles[i] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={particles[i].src} alt="" className="h-10 w-10 object-contain" />
                  )}
                  <span className="font-semibold"><Tx>{ing}</Tx></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-cream py-20 md:py-28" aria-labelledby="related-title">
          <div className="mx-auto max-w-[1600px] px-5 md:px-10">
            <h2 id="related-title" className="display text-5xl md:text-7xl"><T k="drink.another" /></h2>
            <ul className="mt-10 grid gap-5 sm:grid-cols-3">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/drinks/${r.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[1.75rem]" style={{ background: `radial-gradient(120% 80% at 50% 35%, ${r.theme.colors.secondary}, ${r.theme.colors.primary})`, color: r.theme.colors.text }}>
                    <Image src={r.image!} alt={r.name} fill sizes="(max-width: 640px) 90vw, 30vw" className="object-contain p-6 transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-105" />
                    <span className="display absolute bottom-5 left-6 text-4xl">{r.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
