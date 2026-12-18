"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { quoteCart } from "@/app/actions/cart";
import { cartCount, cartSubtotal, useCart } from "@/lib/cart/store";
import { useMoney } from "@/components/site/StoreProvider";
import { useHydrated } from "@/lib/hooks/useHydrated";
import { T, Tx } from "@/components/i18n/T";
import { useT } from "@/lib/i18n/client";

export function BagDrawer() {
  const { lines, open, setOpen, setQuantity, remove, applyQuote, lastAddedKey } = useCart();
  const money = useMoney();
  const mounted = useHydrated();
  const { t, tx } = useT();
  const [syncing, startSync] = useTransition();
  const [syncError, setSyncError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const linesSig = lines.map((l) => `${l.key}x${l.quantity}`).join("|");

  // Re-price against the database whenever the bag opens or its contents change.
  useEffect(() => {
    if (!open || lines.length === 0) return;
    startSync(async () => {
      try {
        const q = await quoteCart(lines.map((l) => ({ key: l.key, productId: l.productId, optionIds: l.optionIds, quantity: l.quantity })));
        applyQuote(q);
        setSyncError(null);
      } catch {
        setSyncError("sync");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, linesSig]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, setOpen]);

  if (!mounted) return null;
  const count = cartCount(lines);
  const subtotal = cartSubtotal(lines);
  const hasInvalid = lines.some((l) => l.invalid);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.button
            type="button"
            aria-label={t("bag.close")}
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t("bag.title")}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-cream text-ink shadow-2xl outline-none"
          >
            <header className="flex items-end justify-between border-b border-ink/10 px-6 pb-5 pt-6">
              <div>
                <p className="eyebrow text-ink/50"><T k="bag.title" /></p>
                <h2 className="display mt-1 text-5xl">{count} <T k={count === 1 ? "bag.drink" : "bag.items"} /></h2>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5" aria-label={t("bag.close")}>
                <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-10 text-center">
                <div className="display text-[7rem] leading-none text-forest-600/15"><T k="bag.empty" /></div>
                <p className="serif-accent -mt-6 text-3xl"><T k="bag.emptyTitle" /></p>
                <p className="mt-3 text-sm text-ink/60"><T k="bag.emptyBody" /></p>
                <Link href="/menu" onClick={() => setOpen(false)} className="btn btn-dark mt-8"><T k="bag.browse" /></Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li
                        key={l.key}
                        layout
                        initial={{ opacity: 0, y: 16, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
                        className={`relative flex gap-4 overflow-hidden rounded-2xl bg-white p-3 pr-4 ${l.key === lastAddedKey ? "ring-2 ring-nectar/70" : "ring-1 ring-ink/5"}`}
                      >
                        <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl" style={{ background: `linear-gradient(160deg, ${l.color}, color-mix(in oklab, ${l.color} 55%, black))` }}>
                          {l.image && <Image src={l.image} alt="" fill sizes="96px" className="object-contain p-1 drop-shadow-xl" />}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link href={`/drinks/${l.slug}`} onClick={() => setOpen(false)} className="display block truncate text-2xl hover:underline">{l.name}</Link>
                              {l.subtitle && <p className="text-xs text-ink/50"><Tx>{l.subtitle}</Tx></p>}
                            </div>
                            <p className="shrink-0 text-sm font-bold tabular-nums">{money(l.unitPrice * l.quantity)}</p>
                          </div>
                          {l.optionLabels.length > 0 && (
                            <p className="mt-1.5 line-clamp-2 text-[0.75rem] leading-snug text-ink/60">{l.optionLabels.map(tx).join(" · ")}</p>
                          )}
                          {l.invalid && <p className="mt-1.5 text-xs font-semibold text-red-700" role="alert">{l.invalid}</p>}
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center rounded-full ring-1 ring-ink/15">
                              <button type="button" className="grid h-8 w-8 place-items-center text-lg" onClick={() => setQuantity(l.key, l.quantity - 1)} aria-label={t("bag.decrease", { name: l.name })}>−</button>
                              <span className="w-7 text-center text-sm font-bold tabular-nums" aria-live="polite">{l.quantity}</span>
                              <button type="button" className="grid h-8 w-8 place-items-center text-lg" onClick={() => setQuantity(l.key, l.quantity + 1)} aria-label={t("bag.increase", { name: l.name })} disabled={l.quantity >= 50}>+</button>
                            </div>
                            <button type="button" onClick={() => remove(l.key)} className="text-xs font-semibold uppercase tracking-wider text-ink/50 hover:text-ink"><T k="bag.remove" /></button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <footer className="border-t border-ink/10 px-6 pb-6 pt-5">
                  {syncError && <p className="mb-3 text-xs text-ink/60"><T k="bag.syncError" /></p>}
                  <div className="flex items-baseline justify-between">
                    <span className="eyebrow text-ink/60"><T k="bag.subtotal" /> {syncing && <span className="ml-1 normal-case tracking-normal">· <T k="bag.updating" /></span>}</span>
                    <span className="display text-4xl tabular-nums">{money(subtotal)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink/50"><T k="bag.finalPrices" /></p>
                  <Link
                    href="/checkout"
                    onClick={() => setOpen(false)}
                    aria-disabled={hasInvalid}
                    className={`btn btn-dark mt-5 w-full ${hasInvalid ? "pointer-events-none opacity-40" : ""}`}
                  >
                    <T k="nav.checkout" /> · {money(subtotal)}
                  </Link>
                  {hasInvalid && <p className="mt-2 text-center text-xs text-red-700"><T k="bag.removeInvalid" /></p>}
                  {/* Keep browsing: on the menu just close the bag, elsewhere go to the menu.
                      (Reads location at click time: usePathname here would block prerendering.) */}
                  <Link
                    href="/menu"
                    onClick={(e) => { if (window.location.pathname === "/menu") e.preventDefault(); setOpen(false); }}
                    className="btn mt-2.5 w-full text-ink ring-1 ring-ink/20 hover:ring-ink"
                  >
                    <T k="bag.keep" />
                  </Link>
                </footer>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
