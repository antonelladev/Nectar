import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getContent, getSettings, getUniverses } from "@/lib/catalog/queries";
import { T, Tx } from "@/components/i18n/T";

export const metadata: Metadata = {
  title: "Our Story",
  description: "How NECTAR began, what we believe in and the ingredients behind every flavour universe.",
  alternates: { canonical: "/story" },
};

type Block = { eyebrow?: string; title?: string; accent?: string; body?: string };
type Values = { title?: string; items?: { title: string; body: string }[] };

export default async function StoryPage() {
  const [intro, philosophy, quality, ingredients, values, settings, universes] = await Promise.all([
    getContent<Block>("story.intro"), getContent<Block>("story.philosophy"), getContent<Block>("story.quality"),
    getContent<Block>("story.ingredients"), getContent<Values>("story.values"), getSettings(), getUniverses(),
  ]);
  const social = Object.entries(settings.social).filter(([, u]) => typeof u === "string" && u.startsWith("http"));
  const pillars = [philosophy, quality, ingredients];

  return (
    <div className="bg-cream">
      <header className="relative overflow-hidden px-5 pb-20 pt-32 md:px-10 md:pb-28 md:pt-44">
        <div className="mx-auto max-w-[1600px]">
          <p className="eyebrow text-forest-600"><Tx>{intro.eyebrow}</Tx></p>
          <h1 className="mt-4 text-[clamp(3.8rem,12vw,12rem)] leading-[0.84]">
            <span className="display block"><Tx>{intro.title}</Tx></span>
            <span className="serif-accent block text-forest-600"><Tx>{intro.accent}</Tx></span>
          </h1>
          <p className="mt-10 max-w-2xl text-xl leading-relaxed text-ink/70 md:text-2xl"><Tx>{intro.body}</Tx></p>
        </div>
      </header>

      <section aria-label="NECTAR" className="relative overflow-hidden bg-sage py-16">
        <div className="flex justify-center px-5">
          {universes.map((u, i) => (
            <div key={u.id} className="relative -mx-4 h-56 w-40 shrink-0 md:-mx-6 md:h-96 md:w-72" style={{ transform: `translateY(${i % 2 ? 24 : 0}px)` }}>
              <Image src={u.image!} alt={u.name} fill sizes="(max-width: 768px) 160px, 288px" className="object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]" />
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1600px] gap-5 px-5 py-24 md:grid-cols-3 md:px-10 md:py-32" aria-label="What we stand for">
        {pillars.map((p, i) => (
          <article key={i} className="rounded-[2rem] bg-white p-8 ring-1 ring-ink/5 md:p-10">
            <span className="display text-2xl text-forest-600">{String(i + 1).padStart(2, "0")}</span>
            <h2 className="display mt-6 text-5xl"><Tx>{p.title}</Tx></h2>
            <p className="mt-5 leading-relaxed text-ink/70"><Tx>{p.body}</Tx></p>
          </article>
        ))}
      </section>

      <section className="bg-pistachio py-24 text-ink md:py-32" aria-labelledby="values-title">
        <div className="mx-auto max-w-[1600px] px-5 md:px-10">
          <h2 id="values-title" className="display text-[clamp(3rem,8vw,7rem)]"><Tx>{values.title}</Tx></h2>
          <ul className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {(values.items ?? []).map((v) => (
              <li key={v.title} className="border-t border-ink/25 pt-6">
                <h3 className="serif-accent text-4xl"><Tx>{v.title}</Tx></h3>
                <p className="mt-3 text-ink/75"><Tx>{v.body}</Tx></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1600px] gap-10 px-5 py-24 md:grid-cols-2 md:px-10 md:py-32" aria-labelledby="contact-title">
        <div>
          <h2 id="contact-title" className="display text-[clamp(3rem,7vw,6rem)]"><T k="story.hello" /></h2>
          <Link href="/menu" className="btn btn-dark mt-8"><T k="story.order" /></Link>
        </div>
        <dl className="grid gap-6 text-lg sm:grid-cols-2">
          {settings.contact.address && <div><dt className="eyebrow text-ink/50"><T k="footer.visit" /></dt><dd className="mt-2"><Tx>{settings.contact.address}</Tx></dd></div>}
          {settings.contact.email && <div><dt className="eyebrow text-ink/50"><T k="auth.email" /></dt><dd className="mt-2"><a className="underline-offset-4 hover:underline" href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a></dd></div>}
          {settings.contact.phone && <div><dt className="eyebrow text-ink/50"><T k="story.phone" /></dt><dd className="mt-2"><a href={`tel:${settings.contact.phone}`}>{settings.contact.phone}</a></dd></div>}
          <div><dt className="eyebrow text-ink/50"><T k="story.social" /></dt><dd className="mt-2">{social.length ? social.map(([n, u]) => <a key={n} href={u as string} target="_blank" rel="noopener noreferrer" className="mr-4 capitalize underline-offset-4 hover:underline">{n}</a>) : <T k="product.comingSoon" />}</dd></div>
        </dl>
      </section>
    </div>
  );
}
