import Link from "next/link";
import { Drop, Logo } from "@/components/brand/Logo";
import { cacheLife, cacheTag } from "next/cache";
import { CONTENT_TAG, SETTINGS_TAG, getContent, getSettings } from "@/lib/catalog/queries";

export async function Footer() {
  "use cache";
  cacheTag(CONTENT_TAG, SETTINGS_TAG);
  cacheLife("hours");
  const [settings, footer] = await Promise.all([getSettings(), getContent<{ blurb?: string }>("footer")]);
  const social = Object.entries(settings.social).filter(([, url]) => typeof url === "string" && url.startsWith("http"));
  return (
    <footer className="relative overflow-hidden bg-sage text-ink">
      <div className="mx-auto grid max-w-[1600px] gap-12 px-6 pb-10 pt-20 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-10">
        <div>
          <Logo className="text-5xl" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink/65">{footer.blurb ?? settings.tagline}</p>
        </div>
        <div>
          <p className="eyebrow text-ink/45">Explore</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-nectar" href="/#explorer">Our drinks</Link></li>
            <li><Link className="hover:text-nectar" href="/menu">Full menu</Link></li>
            <li><Link className="hover:text-nectar" href="/story">Our story</Link></li>
            <li><Link className="hover:text-nectar" href="/cuenta">My account</Link></li>
            <li><Link className="hover:text-nectar" href="/checkout">Checkout</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-ink/45">Visit</p>
          <ul className="mt-4 space-y-2.5 text-sm text-ink/80">
            {settings.contact.address && <li>{settings.contact.address}</li>}
            {settings.contact.hours_note && <li>{settings.contact.hours_note}</li>}
            {settings.contact.phone && <li><a className="hover:text-nectar" href={`tel:${settings.contact.phone}`}>{settings.contact.phone}</a></li>}
            {settings.contact.email && <li><a className="hover:text-nectar" href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a></li>}
          </ul>
        </div>
        <div>
          <p className="eyebrow text-ink/45">Follow</p>
          {social.length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-sm capitalize">
              {social.map(([name, url]) => (
                <li key={name}><a className="hover:text-nectar" href={url as string} target="_blank" rel="noopener noreferrer">{name}</a></li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink/50">Social channels coming soon.</p>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none select-none px-4 md:px-8">
        <div className="display flex items-end justify-center gap-[2vw] whitespace-nowrap text-[23vw] leading-[0.72] text-ink/[0.06]">
          <Drop className="h-[0.7em] w-auto" />NECTAR
        </div>
      </div>
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2 border-t border-ink/10 px-6 py-6 text-xs text-ink/45 md:flex-row md:justify-between md:px-10">
        <p>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</p>
        <p className="eyebrow !text-[0.62rem]">Every sip, a new experience.</p>
      </div>
    </footer>
  );
}
