import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signOutCustomer } from "@/app/actions/account";
import { serverClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/pricing";
import { getSettings } from "@/lib/catalog/queries";
import { NavTone } from "@/components/site/NavTone";
import { T } from "@/components/i18n/T";
import { getLang } from "@/lib/i18n/server";
import { dateLocale } from "@/lib/i18n/config";
import type { MessageKey } from "@/lib/i18n/messages";

export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

export default function AccountPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-5 pb-24 pt-32 md:pt-40" aria-busy="true" />}>
      <Account />
    </Suspense>
  );
}

async function Account() {
  const db = await serverClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect("/cuenta/entrar");
  const [{ data: orders }, settings] = await Promise.all([
    db.from("orders").select("number, status, payment_status, total, currency, scheduled_for, fulfillment, created_at, order_items(product_name, quantity)").order("created_at", { ascending: false }).limit(30),
    getSettings(),
  ]);
  const name = (auth.user.user_metadata?.full_name as string | undefined) ?? auth.user.email ?? "";
  const lang = await getLang();

  return (
    <>
      <NavTone fg="#1d2118" bg="#e6ebd8" />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-32 md:pt-40">
        <p className="eyebrow text-forest-600"><T k="acc.eyebrow" /></p>
        <h1 className="display mt-3 text-6xl md:text-7xl"><T k="acc.hi" vars={{ name: name.split(" ")[0] }} /></h1>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/menu" className="btn btn-dark"><T k="acc.again" /></a>
          <form action={signOutCustomer}><button type="submit" className="btn btn-ghost text-ink"><T k="acc.signOut" /></button></form>
        </div>

        <h2 className="display mt-14 text-4xl"><T k="acc.orders" /></h2>
        {orders?.length ? (
          <ul className="mt-6 divide-y divide-ink/10">
            {orders.map((o) => (
              <li key={o.number} className="py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-bold">{o.number}</span>
                  <span className="text-sm font-semibold uppercase tracking-wider text-forest-600"><T k={`status.${o.status}` as MessageKey} />{o.payment_status === "awaiting" ? <> · <T k="acc.qrUnpaid" /></> : o.payment_status === "reported" ? <> · <T k="acc.checking" /></> : o.payment_status === "paid" ? <> · <T k="acc.paid" /></> : null}</span>
                </div>
                <p className="mt-1 text-sm text-ink/65">
                  {(o.order_items as { product_name: string; quantity: number }[]).map((i) => `${i.quantity}× ${i.product_name}`).join(" · ")}
                </p>
                <p className="mt-1 text-sm text-ink/65">
                  <T k={o.fulfillment === "pickup" ? "co.pickup" : "co.delivery"} /> · {new Intl.DateTimeFormat(dateLocale(lang), { timeZone: settings.timezone, dateStyle: "medium", timeStyle: "short" }).format(new Date(o.scheduled_for))} · {formatMoney(Number(o.total), o.currency, settings.locale)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-3xl bg-white/60 p-6 text-ink/70"><T k="acc.none" /></p>
        )}
      </main>
    </>
  );
}
