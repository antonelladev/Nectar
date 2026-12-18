"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { quoteCart } from "@/app/actions/cart";
import { getSlots, placeOrder } from "@/app/actions/order";
import { cartSubtotal, useCart } from "@/lib/cart/store";
import { BO_MOBILE_HINT, normalizeBoMobile } from "@/lib/phone";
import { useMoney } from "@/components/site/StoreProvider";
import { useHydrated } from "@/lib/hooks/useHydrated";
import type { PaymentMethod, StoreSettings } from "@/lib/catalog/types";

type Props = {
  settings: Pick<StoreSettings, "pickupEnabled" | "deliveryEnabled" | "deliveryFee" | "deliveryMinOrder" | "deliveryNotes" | "timezone" | "locale" | "orderingOpen">;
  paymentMethods: PaymentMethod[];
  daysAhead: number;
};

function dayList(tz: string, locale: string, n: number) {
  const fmtKey = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const fmtLabel = new Intl.DateTimeFormat(locale, { timeZone: tz, weekday: "short", day: "numeric", month: "short" });
  return Array.from({ length: n + 1 }, (_, i) => {
    const d = new Date(Date.now() + i * 86400000);
    return { key: fmtKey.format(d), label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : fmtLabel.format(d), sub: fmtLabel.format(d) };
  });
}

export function CheckoutForm({ settings, paymentMethods, daysAhead, defaultName = "" }: Props & { defaultName?: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { lines, applyQuote, clear } = useCart();
  const money = useMoney();
  const days = useMemo(() => (hydrated ? dayList(settings.timezone, settings.locale, daysAhead) : []), [hydrated, settings.timezone, settings.locale, daysAhead]);
  const timeFmt = useMemo(() => new Intl.DateTimeFormat(settings.locale, { timeZone: settings.timezone, hour: "numeric", minute: "2-digit" }), [settings]);

  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">(settings.pickupEnabled ? "pickup" : "delivery");
  const [pickedDay, setDay] = useState("");
  const day = pickedDay || days[0]?.key || "";
  const [slots, setSlots] = useState<{ slot: string; remaining: number }[] | null>(null);
  const [slot, setSlot] = useState("");
  const [payment, setPayment] = useState(paymentMethods[0]?.slug ?? "");
  const [form, setForm] = useState({ name: defaultName, phone: "", address: "", notes: "" });
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneOk = normalizeBoMobile(form.phone) !== null;
  const phoneError = phoneTouched && form.phone.trim() && !phoneOk ? BO_MOBILE_HINT : undefined;
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [submitting, startSubmit] = useTransition();
  const [loadingSlots, startSlots] = useTransition();
  const [verified, setVerified] = useState(false);

  // Re-price the bag on arrival.
  const sig = lines.map((l) => `${l.key}x${l.quantity}`).join("|");
  useEffect(() => {
    if (!hydrated || lines.length === 0) return;
    let cancelled = false;
    quoteCart(lines.map((l) => ({ key: l.key, productId: l.productId, optionIds: l.optionIds, quantity: l.quantity })))
      .then((q) => { if (!cancelled) { applyQuote(q); setVerified(true); } })
      .catch(() => { if (!cancelled) setVerified(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, sig]);

  // Load slots for the chosen day.
  useEffect(() => {
    if (!day) return;
    let cancelled = false;
    startSlots(async () => {
      try {
        const s = await getSlots(day);
        if (cancelled) return;
        setSlots(s);
        setSlot((cur) => (s.some((x) => x.slot === cur) ? cur : ""));
      } catch {
        if (!cancelled) setSlots([]);
      }
    });
    return () => { cancelled = true; };
  }, [day]);

  if (!hydrated) return <div className="min-h-[60vh]" aria-busy="true" />;

  const valid = lines.filter((l) => !l.invalid);
  const subtotal = cartSubtotal(lines);
  const fee = fulfillment === "delivery" ? settings.deliveryFee : 0;
  const total = Math.round((subtotal + fee) * 100) / 100;
  const belowMin = fulfillment === "delivery" && subtotal < settings.deliveryMinOrder;

  if (lines.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="display text-[clamp(4rem,14vw,10rem)] leading-none text-forest-600/25">YOUR BAG IS EMPTY</p>
        <p className="serif-accent mt-2 text-3xl">Every great order starts with one sip.</p>
        <Link href="/menu" className="btn btn-dark mt-10">Explore the menu</Link>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) { setError({ message: "Please enter your name.", field: "name" }); return; }
    if (!phoneOk) { setPhoneTouched(true); setError({ message: form.phone.trim() ? BO_MOBILE_HINT : "Please enter your mobile number.", field: "phone" }); return; }
    if (fulfillment === "delivery" && form.address.trim().length < 6) { setError({ message: "Please enter a delivery address.", field: "address" }); return; }
    startSubmit(async () => {
      const res = await placeOrder({
        name: form.name,
        phone: form.phone,
        fulfillment,
        scheduledFor: slot,
        address: fulfillment === "delivery" ? form.address : undefined,
        notes: form.notes || undefined,
        paymentMethod: payment,
        items: valid.map((l) => ({ productId: l.productId, optionIds: l.optionIds, quantity: l.quantity })),
      });
      if (!res.ok) {
        setError({ message: res.error, field: res.field });
        if (/time|slot/i.test(res.error)) getSlots(day).then(setSlots).catch(() => {});
        return;
      }
      clear();
      router.push(`/order/${res.number}?t=${res.token}`);
    });
  };

  const fieldErr = (f: string) => (error?.field === f ? error.message : undefined);
  const inputCls = "h-12 w-full rounded-xl bg-white px-4 sm:h-14 sm:rounded-2xl sm:px-5 text-base ring-1 ring-ink/10 placeholder:text-ink/35 focus:outline-none focus:ring-2 focus:ring-forest-600 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-600";

  return (
    <form onSubmit={submit} className="grid grid-cols-[minmax(0,1fr)] gap-8 sm:gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16" noValidate>
      <div className="min-w-0 space-y-9 sm:space-y-12">
        {!settings.orderingOpen && <p role="alert" className="rounded-2xl bg-red-50 p-5 font-semibold text-red-800">We are not taking orders right now. Please check back soon.</p>}

        <Step n={1} title="Your details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={fieldErr("name")}>
              <input id="checkout-name" className={inputCls} autoComplete="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!fieldErr("name")} placeholder="Your name" />
            </Field>
            <Field label="Mobile (WhatsApp)" error={phoneError ?? fieldErr("phone")}>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-ink/55 sm:left-5" aria-hidden="true">+591</span>
                <input
                  id="checkout-phone"
                  className={`${inputCls} pl-16 sm:pl-[4.25rem]`}
                  type="tel" autoComplete="tel-national" inputMode="numeric" required maxLength={16}
                  value={form.phone}
                  onChange={(e) => { setForm({ ...form, phone: e.target.value }); if (phoneTouched) setPhoneTouched(false); }}
                  onBlur={() => setPhoneTouched(true)}
                  aria-invalid={!!phoneError || !!fieldErr("phone")}
                  aria-label="Mobile number, Bolivia (+591)"
                  placeholder="7123 4567"
                />
              </div>
            </Field>
          </div>
        </Step>

        <Step n={2} title="How would you like it?">
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Fulfilment">
            {([["pickup", "Pickup", "Collect at our counter", settings.pickupEnabled], ["delivery", "Delivery", settings.deliveryNotes ?? "To your door", settings.deliveryEnabled]] as const).map(([k, label, sub, enabled]) => (
              <button key={k} type="button" role="radio" aria-checked={fulfillment === k} disabled={!enabled} onClick={() => setFulfillment(k)}
                className={`min-w-0 rounded-xl p-3.5 text-left sm:rounded-2xl sm:p-5 transition sm:p-5 ${fulfillment === k ? "bg-forest text-cream" : "bg-white ring-1 ring-ink/10 hover:ring-ink/30"} disabled:opacity-40`}>
                <span className="display block text-xl sm:text-3xl">{label}</span>
                <span className="mt-1 block text-xs opacity-70">{enabled ? sub : "Not available right now"}</span>
              </button>
            ))}
          </div>
          {fulfillment === "delivery" && (
            <div className="mt-4">
              <Field label="Delivery address" error={fieldErr("address")}>
                <input id="checkout-address" className={inputCls} autoComplete="street-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street, number, reference" />
              </Field>
              {belowMin && <p className="mt-2 text-sm text-red-700">Delivery minimum is {money(settings.deliveryMinOrder)}.</p>}
            </div>
          )}
        </Step>

        <Step n={3} title={fulfillment === "pickup" ? "Pickup time" : "Delivery time"}>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Day">
            {days.map((d) => (
              <button key={d.key} type="button" role="radio" aria-checked={day === d.key} onClick={() => setDay(d.key)}
                className={`shrink-0 rounded-xl px-3.5 py-2.5 text-left sm:rounded-2xl sm:px-4 sm:py-3 transition ${day === d.key ? "bg-forest text-cream" : "bg-white ring-1 ring-ink/10 hover:ring-ink/30"}`}>
                <span className="block text-[0.8rem] font-bold sm:text-sm">{d.label}</span>
                <span className="block text-[0.7rem] opacity-60 sm:text-xs">{d.sub}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 min-h-24" aria-busy={loadingSlots}>
            {slots === null || loadingSlots ? (
              <p className="text-sm text-ink/50">Checking available times…</p>
            ) : slots.length === 0 ? (
              <p className="rounded-xl bg-white p-4 text-sm text-ink/60 ring-1 ring-ink/10 sm:rounded-2xl sm:p-5">No times left for this day. Please choose another day.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5" role="radiogroup" aria-label="Time">
                {slots.map((s) => (
                  <button key={s.slot} type="button" role="radio" aria-checked={slot === s.slot} onClick={() => setSlot(s.slot)}
                    className={`rounded-xl py-3 text-sm font-semibold tabular-nums transition ${slot === s.slot ? "bg-forest text-cream" : "bg-white ring-1 ring-ink/10 hover:ring-ink/30"}`}>
                    {timeFmt.format(new Date(s.slot))}
                    {s.remaining <= 2 && <span className="block text-[0.6rem] font-bold uppercase tracking-wider opacity-60">{s.remaining} left</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          {fieldErr("scheduledFor") && <p className="mt-2 text-sm text-red-700">{fieldErr("scheduledFor")}</p>}
        </Step>

        <Step n={4} title="Payment">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
            {paymentMethods.map((m) => (
              <button key={m.slug} type="button" role="radio" aria-checked={payment === m.slug} onClick={() => setPayment(m.slug)}
                className={`rounded-xl p-4 text-left transition sm:rounded-2xl sm:p-5 ${payment === m.slug ? "bg-forest text-cream" : "bg-white ring-1 ring-ink/10 hover:ring-ink/30"}`}>
                <span className="block text-[0.95rem] font-bold sm:text-base">{m.name}</span>
                {m.instructions && <span className="mt-1 block text-xs opacity-70">{m.instructions}</span>}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink/50">
            {paymentMethods.find((m) => m.slug === payment)?.kind === "bank_qr"
              ? "Right after you place the order you will see our QR with the exact amount. We start preparing your drinks once the payment arrives."
              : "No online payment is taken. You pay when you collect your order."}
          </p>
        </Step>

        <Step n={5} title="Anything else?">
          <Field label="Notes (optional)">
            <textarea className={`${inputCls} h-24 resize-none py-3 sm:h-28 sm:py-4`} maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Allergies, a name for the cup…" />
          </Field>
        </Step>
      </div>

      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-[1.5rem] bg-white p-5 ring-1 ring-ink/5 sm:rounded-[2rem] md:p-8">
          <div className="flex items-baseline justify-between">
            <h2 className="display text-3xl sm:text-4xl">Your order</h2>
            <span className={`text-xs font-semibold ${verified ? "text-forest-600" : "text-ink/40"}`}>{verified ? "✓ Prices confirmed" : "Confirming prices…"}</span>
          </div>
          <ul className="mt-6 divide-y divide-ink/10">
            {lines.map((l) => (
              <li key={l.key} className="flex gap-4 py-4">
                <div className="relative h-16 w-13 shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-16 sm:rounded-xl" style={{ background: l.color }}>
                  {l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-contain p-0.5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <p className="font-bold">{l.quantity} × {l.name}</p>
                    <p className="font-bold tabular-nums">{money(l.unitPrice * l.quantity)}</p>
                  </div>
                  {l.optionLabels.length > 0 && <p className="mt-1 text-xs leading-snug text-ink/55">{l.optionLabels.join(" · ")}</p>}
                  {l.invalid && <p className="mt-1 text-xs font-semibold text-red-700">{l.invalid} — it won&apos;t be included.</p>}
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-ink/10 pt-5 text-sm">
            <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd className="tabular-nums">{money(subtotal)}</dd></div>
            {fulfillment === "delivery" && <div className="flex justify-between"><dt className="text-ink/60">Delivery</dt><dd className="tabular-nums">{money(fee)}</dd></div>}
            <div className="flex items-baseline justify-between pt-2"><dt className="eyebrow">Total</dt><dd className="display text-4xl tabular-nums sm:text-5xl">{money(total)}</dd></div>
          </dl>
          {error && (!error.field || error.field === "auth") && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error.message}</p>}
          <button type="submit" disabled={submitting || valid.length === 0 || !slot || belowMin || !settings.orderingOpen} className="btn btn-dark mt-6 h-13 w-full sm:h-14">
            {submitting ? "Placing your order…" : `Confirm order · ${money(total)}`}
          </button>
          {error?.field && error.field !== "auth" && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
              {error.message}{" "}
              {FIELD_IDS[error.field] && (
                <button type="button" className="underline" onClick={() => {
                  const el = document.getElementById(FIELD_IDS[error.field!]);
                  el?.scrollIntoView({ behavior: "smooth", block: "center" });
                  el?.focus({ preventScroll: true });
                }}>Go to field</button>
              )}
            </p>
          )}
          {!slot && <p className="mt-2 text-center text-xs text-ink/50">Choose a time to continue.</p>}
        </div>
      </aside>
    </form>
  );
}

const FIELD_IDS: Record<string, string> = { name: "checkout-name", phone: "checkout-phone", address: "checkout-address" };

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 flex items-baseline gap-2.5 sm:mb-5 sm:gap-3">
        <span className="display text-lg text-forest-600 sm:text-2xl">{String(n).padStart(2, "0")}</span>
        <span className="display text-[1.65rem] leading-none sm:text-4xl">{title}</span>
      </h2>
      {children}
    </section>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink/60 sm:mb-2 sm:text-xs">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-sm text-red-700">{error}</span>}
    </label>
  );
}
