"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Drop } from "@/components/brand/Logo";
import { formatMoney } from "@/lib/pricing";
import type { UniverseTheme } from "@/lib/catalog/types";
import { QrPayment } from "./QrPayment";
import { Fragment } from "react";
import { T, Tx } from "@/components/i18n/T";
import { useT } from "@/lib/i18n/client";
import { dateLocale } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/messages";

export type PublicOrder = {
  number: string; status: string; customer_name: string; fulfillment: "pickup" | "delivery"; scheduled_for: string;
  delivery_address: string | null; payment_method: string; subtotal: number; delivery_fee: number; total: number; currency: string;
  notes: string | null;
  payment_kind?: "in_person" | "bank_qr"; payment_status?: "not_required" | "awaiting" | "reported" | "paid";
  payment_qr?: string | null; payment_instructions?: string | null;
  items: { name: string; image: string | null; quantity: number; unit_price: number; line_total: number; theme: Partial<UniverseTheme> | null; options: { group: string; name: string; price_delta: number }[] }[];
};

const CONFETTI = ["/assets/particles/strawberry.webp", "/assets/particles/tea-leaf.webp", "/assets/particles/blueberry.webp", "/assets/particles/mango-slice.webp", "/assets/particles/coffee-bean.webp", "/assets/particles/lavender.webp", "/assets/particles/white-chocolate.webp", "/assets/particles/passion-fruit.webp"];

export function ThankYou({ order, token, timezone, locale }: { order: PublicOrder; token: string; timezone: string; locale: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const money = (n: number) => formatMoney(Number(n), order.currency, locale);
  const { lang } = useT();
  const when = new Intl.DateTimeFormat(dateLocale(lang), { timeZone: timezone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(order.scheduled_for));
  const first = order.items[0]?.theme?.colors;

  useEffect(() => {
    const s = document.documentElement.style;
    s.setProperty("--nav-fg", "#F5F0E3");
    s.setProperty("--nav-bg", "#12261A");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => { s.removeProperty("--nav-fg"); s.removeProperty("--nav-bg"); };
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "expo.out" } })
        .from("[data-ty-drop]", { scale: 0, rotation: -40, duration: 0.9 })
        .from("[data-ty-line]", { yPercent: 110, duration: 1, stagger: 0.08 }, 0.15)
        .from("[data-ty-fade]", { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.07 }, 0.5)
        .from("[data-ty-c]", { y: () => gsap.utils.random(300, 600), x: () => gsap.utils.random(-200, 200), rotation: () => gsap.utils.random(-180, 180), autoAlpha: 0, duration: 1.8, stagger: 0.05, ease: "power3.out" }, 0.2);
      gsap.utils.toArray<HTMLElement>("[data-ty-c]").forEach((el, i) =>
        gsap.to(el, { y: "-=18", rotation: `+=${i % 2 ? 12 : -12}`, duration: 3 + (i % 3), yoyo: true, repeat: -1, ease: "sine.inOut", delay: 2 }));
    }, ref);
    return () => { ctx.revert(); s.removeProperty("--nav-fg"); s.removeProperty("--nav-bg"); };
  }, []);

  return (
    <div ref={ref} className="grain relative min-h-[100svh] overflow-clip bg-sage pb-20 pt-28 text-ink md:pt-36">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[30%] h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-[120px]" style={{ background: first?.secondary ?? "#8EAB5D" }} />
      {CONFETTI.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} data-ty-c src={src} alt="" aria-hidden="true" className="pointer-events-none absolute w-[7vmin] min-w-12 drop-shadow-xl"
          style={{ left: `${[6, 88, 14, 80, 4, 92, 22, 72][i]}%`, top: `${[18, 14, 62, 58, 40, 36, 86, 84][i]}%`, filter: i % 3 === 2 ? "blur(2px)" : undefined }} />
      ))}

      <div className="relative mx-auto max-w-5xl px-5 text-center md:px-10">
        <Drop data-ty-drop className="mx-auto h-16 w-auto text-nectar" />
        <h1 className="mt-6 text-[clamp(3.2rem,10vw,8.5rem)] leading-[0.86]">
          <span className="block overflow-hidden"><span data-ty-line className="display block"><T k="ty.line1" /></span></span>
          <span className="block overflow-hidden"><span data-ty-line className="display block"><T k="ty.line2" /></span></span>
        </h1>
        <p data-ty-fade className="serif-accent mt-5 text-3xl text-nectar"><T k="ty.hands" vars={{ name: order.customer_name.split(" ")[0] }} /></p>
        <div data-ty-fade className="mx-auto mt-10 inline-flex flex-col items-center rounded-[1.75rem] bg-cream/[0.07] px-8 py-5 ring-1 ring-cream/15">
          <span className="eyebrow text-ink/60"><T k="ty.number" /></span>
          <span className="display mt-1 text-5xl tracking-wide md:text-6xl">{order.number}</span>
        </div>
      </div>

      <div data-ty-fade className="relative mx-auto mt-14 grid max-w-5xl gap-5 px-5 md:grid-cols-[1.4fr_1fr] md:px-10">
        <section className="rounded-[2rem] bg-cream p-6 text-ink md:p-8" aria-labelledby="summary-title">
          <h2 id="summary-title" className="display text-4xl"><T k="ty.summary" /></h2>
          <ul className="mt-5 divide-y divide-ink/10">
            {order.items.map((it, i) => (
              <li key={i} className="flex gap-4 py-4">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl" style={{ background: it.theme?.colors?.primary ?? "#294D32" }}>
                  {it.image && <Image src={it.image} alt="" fill sizes="64px" className="object-contain" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3"><p className="font-bold">{it.quantity} × {it.name}</p><p className="font-bold tabular-nums">{money(it.line_total)}</p></div>
                  <p className="mt-1 text-xs leading-snug text-ink/55">{it.options.map((o) => <Fragment key={o.name}>{o !== it.options[0] && " · "}<Tx>{o.name}</Tx></Fragment>)}</p>
                </div>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ink/60"><T k="bag.subtotal" /></dt><dd className="tabular-nums">{money(order.subtotal)}</dd></div>
            {Number(order.delivery_fee) > 0 && <div className="flex justify-between"><dt className="text-ink/60"><T k="co.delivery" /></dt><dd className="tabular-nums">{money(order.delivery_fee)}</dd></div>}
            <div className="flex items-baseline justify-between pt-1"><dt className="eyebrow">Total</dt><dd className="display text-4xl tabular-nums">{money(order.total)}</dd></div>
          </dl>
        </section>
        <section className="flex flex-col gap-5">
          <div className="rounded-[2rem] bg-cream/[0.07] p-6 ring-1 ring-cream/15 md:p-8">
            <p className="eyebrow text-ink/60"><T k={order.fulfillment === "pickup" ? "co.pickup" : "co.delivery"} /></p>
            <p className="display mt-2 text-3xl leading-tight first-letter:uppercase">{when}</p>
            {order.delivery_address && <p className="mt-2 text-sm text-ink/70">{order.delivery_address}</p>}
          </div>
          {order.payment_kind === "bank_qr" && order.status !== "cancelled" ? (
            <QrPayment number={order.number} token={token} status={order.payment_status ?? "awaiting"} qr={order.payment_qr ?? null}
              total={money(order.total)} methodName={order.payment_method} instructions={order.payment_instructions ?? null} />
          ) : (
            <div className="rounded-[2rem] bg-cream/[0.07] p-6 ring-1 ring-cream/15 md:p-8">
              <p className="eyebrow text-ink/60"><T k="co.payment" /></p>
              <p className="mt-2 font-bold"><Tx>{order.payment_method}</Tx></p>
              <p className="mt-1 text-sm text-ink/60"><T k="ty.nothingCharged" /></p>
            </div>
          )}
          <Link href="/" className="btn bg-cream text-forest hover:-translate-y-0.5"><T k="ty.back" /></Link>
        </section>
      </div>
      <p className="relative mt-10 text-center text-xs text-ink/45"><T k="ty.keep" /> <T k="ty.status" />{" "}<T k={`status.${order.status}` as MessageKey} />.</p>
    </div>
  );
}
