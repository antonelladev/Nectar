"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Category, Product } from "@/lib/catalog/types";
import { defaultSelection, unitPrice } from "@/lib/pricing";
import { lineFromSelection } from "@/lib/cart/fromProduct";
import { useCart } from "@/lib/cart/store";
import { useMoney } from "@/components/site/StoreProvider";
import { T, Tx } from "@/components/i18n/T";
import { useT } from "@/lib/i18n/client";

type Sort = "featured" | "price-asc" | "price-desc" | "name";

/** Search and sort only earn their space once the menu is long enough to need them. */
const TOOLS_FROM = 12;

export function MenuBrowser({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [cat, setCat] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("featured");
  const money = useMoney();
  const add = useCart((s) => s.add);
  const { t, tx } = useT();

  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, products.filter((p) => p.categorySlugs.includes(c.slug)).length])), [categories, products]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = products.filter((p) => {
      if (cat !== "all" && !p.categorySlugs.includes(cat)) return false;
      if (!q) return true;
      return [p.name, p.subtitle, p.description, ...p.ingredients, ...p.tags].flatMap((s) => (s ? [s, tx(s)] : [])).join(" ").toLowerCase().includes(q);
    });
    const price = (p: Product) => unitPrice(p, defaultSelection(p));
    return [...filtered].sort((a, b) => {
      if (sort === "price-asc") return price(a) - price(b);
      if (sort === "price-desc") return price(b) - price(a);
      if (sort === "name") return a.name.localeCompare(b.name);
      return Number(b.available && !!b.image) - Number(a.available && !!a.image) || a.sortOrder - b.sortOrder;
    });
  }, [products, cat, query, sort, tx]);

  const activeCategory = categories.find((c) => c.slug === cat);
  const showTools = products.length >= TOOLS_FROM;
  // The filter bar is sticky only from md up; on phones it scrolls away instead of floating over the cards.
  // Skip empty categories and ones that just repeat "All".
  const tabs = [{ slug: "all", name: "", count: products.length }, ...categories.map((c) => ({ slug: c.slug, name: c.name, count: counts[c.slug] ?? 0 })).filter((c) => c.count > 0 && c.count < products.length)];

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10">
      {(tabs.length > 1 || showTools) && (
      <div className="relative z-20 -mx-5 border-b border-ink/10 bg-cream px-5 py-3 md:sticky md:top-20 md:-mx-10 md:bg-cream/90 md:px-10 md:py-4 md:backdrop-blur-xl">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1" role="tablist" aria-label={t("menu.categories")}>
            {tabs.map((c) => (
              <button
                key={c.slug}
                type="button"
                role="tab"
                aria-selected={cat === c.slug}
                onClick={() => setCat(c.slug)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-[0.7rem] md:px-4 md:py-2.5 md:text-[0.75rem] font-bold uppercase tracking-[0.14em] transition-colors ${cat === c.slug ? "bg-forest text-cream" : "ring-1 ring-ink/15 hover:ring-ink/40"}`}
              >
                {c.slug === "all" ? <T k="menu.all" /> : <Tx>{c.name}</Tx>} <span className="ml-1 opacity-55">{c.count}</span>
              </button>
            ))}
          </div>
          {showTools && (
          <div className="flex gap-2">
            <label className="relative flex-1 lg:w-72">
              <span className="sr-only"><T k="menu.search" /></span>
              <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-50" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("menu.searchPh")}
                className="h-11 w-full rounded-full bg-white pl-11 pr-4 text-sm ring-1 ring-ink/10 placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-forest-600"
              />
            </label>
            <label className="relative">
              <span className="sr-only"><T k="menu.sort" /></span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-11 appearance-none rounded-full bg-white pl-4 pr-9 text-sm font-semibold ring-1 ring-ink/10 focus:outline-none focus:ring-2 focus:ring-forest-600">
                <option value="featured">{t("menu.featured")}</option>
                <option value="price-asc">{t("menu.priceAsc")}</option>
                <option value="price-desc">{t("menu.priceDesc")}</option>
                <option value="name">{t("menu.nameAz")}</option>
              </select>
              <svg className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </label>
          </div>
          )}
        </div>
      </div>
      )}

      {activeCategory?.description && <p className="mt-8 text-lg text-ink/60"><Tx>{activeCategory.description}</Tx></p>}

      {list.length === 0 ? (
        <div className="py-28 text-center">
          <p className="display text-6xl text-ink/15"><T k="menu.nothing" /></p>
          <p className="serif-accent mt-2 text-2xl">{query ? <T k="menu.noMatch" vars={{ q: query }} /> : <T k="menu.preparing" />}</p>
          <button type="button" onClick={() => { setCat("all"); setQuery(""); }} className="btn btn-dark mt-8"><T k="menu.seeAll" /></button>
        </div>
      ) : (
        <motion.ul layout className="mt-6 grid gap-4 sm:grid-cols-2 md:mt-8 md:gap-5 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((p) => {
              const c = p.theme.colors;
              const sel = defaultSelection(p);
              const orderable = p.available && !!p.image;
              return (
                <motion.li key={p.id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="group flex overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-ink/5">
                  <Link href={`/drinks/${p.slug}`} className="relative w-[42%] shrink-0 overflow-hidden" style={{ background: `radial-gradient(120% 90% at 50% 30%, ${c.secondary}, ${c.primary})` }} aria-label={t("menu.details", { name: p.name })}>
                    {p.image ? (
                      <Image src={p.image} alt={p.name} fill sizes="(max-width: 640px) 40vw, 18vw" className="object-contain p-3 transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-105 group-hover:-rotate-2" />
                    ) : (
                      <span className="display absolute inset-0 grid place-items-center text-4xl" style={{ color: c.accent }}>{p.theme.word}</span>
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col p-4 md:p-5">
                    <div className="flex flex-col gap-1 min-[420px]:flex-row min-[420px]:items-start min-[420px]:justify-between min-[420px]:gap-2">
                      <div className="min-w-0">
                        <h3 className="display text-[1.7rem] leading-[0.95] md:text-3xl">{p.name}</h3>
                        <p className="text-xs text-ink/50"><Tx>{p.subtitle}</Tx></p>
                      </div>
                      <p className="display shrink-0 text-xl tabular-nums min-[420px]:text-2xl">{money(unitPrice(p, sel))}</p>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink/65 md:line-clamp-3"><Tx>{p.description}</Tx></p>
                    <p className={`mt-3 inline-flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] ${orderable ? "text-forest-600" : "text-ink/40"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${orderable ? "bg-forest-600" : "bg-ink/30"}`} />
                      <T k={orderable ? "menu.today" : p.tags.includes("coming-soon") ? "product.comingSoon" : "product.soldOut"} />
                    </p>
                    {/* Two clear choices per card: quick add with the default recipe, or customise (size, milk, extras). */}
                    <div className="mt-auto pt-4">
                      <button type="button" disabled={!orderable} onClick={() => add(lineFromSelection(p, sel))} className="btn btn-dark h-11 w-full px-3 text-[0.7rem]" aria-label={t("menu.addAria", { name: p.name })}><T k={orderable ? "product.add" : "menu.notYet"} /></button>
                      {orderable && (
                        <Link href={`/drinks/${p.slug}`} className="mt-2 flex items-center justify-center gap-1.5 py-1.5 text-[0.72rem] font-bold uppercase tracking-[0.14em] text-forest-600 hover:text-ink">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" strokeLinecap="round" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
                          <T k="product.customize" /><span className="sr-only"> {p.name}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}
