"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/brand/Logo";
import { cartCount, useCart } from "@/lib/cart/store";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { T } from "@/components/i18n/T";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { useT } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";

const LINKS: { href: string; label: MessageKey }[] = [
  { href: "/", label: "nav.home" },
  { href: "/#explorer", label: "nav.drinks" },
  { href: "/menu", label: "nav.menu" },
  { href: "/story", label: "nav.story" },
  { href: "/cuenta", label: "nav.account" },
];

export function Navbar() {
  const lines = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const mounted = useHydrated();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const count = mounted ? cartCount(lines) : 0;
  const { t } = useT();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 text-[var(--nav-fg,#141210)] transition-[background-color,backdrop-filter,color] duration-500"
      data-scrolled={scrolled}
    >
      <div
        className={`nav-surface absolute inset-0 -z-10 transition-opacity duration-500 ${scrolled ? "opacity-100" : "opacity-0"}`}
      />
      <nav className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 md:h-20 md:px-10" aria-label={t("nav.main")}>
        <Link href="/" className="text-[1.7rem] md:text-[2rem]" aria-label={t("nav.logo")}>
          <Logo />
        </Link>

        <Suspense fallback={<DesktopLinks pathname={null} />}>
          <CurrentDesktopLinks />
        </Suspense>

        <div className="flex items-center gap-2 md:gap-3">
          <LanguageSwitch />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-current/10"
            aria-label={t(count === 1 ? "nav.bagOne" : "nav.bagMany", { n: count })}
          >
            <BagIcon />
            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  key={count}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-nectar px-1 text-[0.68rem] font-extrabold text-ink"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          <Link
            href="/menu"
            className="hidden h-11 items-center rounded-full bg-[var(--nav-fg,#141210)] px-5 text-[0.75rem] font-bold uppercase tracking-[0.18em] text-[var(--nav-bg,#f5f0e3)] transition-transform duration-300 hover:-translate-y-0.5 sm:inline-flex"
          >
            <T k="nav.order" />
          </Link>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full lg:hidden"
            onClick={() => setMenu((m) => !m)}
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label={t(menu ? "nav.closeMenu" : "nav.openMenu")}
          >
            <span className="relative block h-3 w-6">
              <span className={`absolute left-0 top-0 h-[2px] w-full bg-current transition-transform duration-300 ${menu ? "translate-y-[5px] rotate-45" : ""}`} />
              <span className={`absolute bottom-0 left-0 h-[2px] w-full bg-current transition-transform duration-300 ${menu ? "-translate-y-[5px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menu && (
          <motion.div
            id="mobile-menu"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 -z-10 flex flex-col justify-end bg-sage px-6 pb-12 pt-24 text-ink lg:hidden"
          >
            <ul className="space-y-1">
              {[...LINKS, { href: "/checkout", label: "nav.checkout" as MessageKey }].map((l, i) => (
                <motion.li key={l.href} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                  <Link href={l.href} onClick={() => setMenu(false)} className="display block text-[16vw] leading-[0.95]"><T k={l.label} /></Link>
                </motion.li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
              <p className="eyebrow text-ink/60"><T k="brand.tagline" /></p>
              <LanguageSwitch size="lg" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function BagIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" strokeLinejoin="round" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" strokeLinecap="round" />
    </svg>
  );
}

function CurrentDesktopLinks() {
  return <DesktopLinks pathname={usePathname()} />;
}

function DesktopLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="hidden items-center gap-9 lg:flex">
      {LINKS.map((l) => {
        const active = l.href === pathname;
        return (
          <li key={l.href}>
            <Link href={l.href} className="group relative py-2 text-[0.78rem] font-semibold uppercase tracking-[0.2em]" aria-current={active ? "page" : undefined}>
              <T k={l.label} />
              <span className={`absolute -bottom-0.5 left-0 h-[1.5px] w-full origin-left bg-current transition-transform duration-500 ease-[var(--ease-expo)] ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
