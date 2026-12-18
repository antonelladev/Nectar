import Link from "next/link";
import { Card, Empty, PageHeader, PaymentPill, StatusPill } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { getSettings } from "@/lib/catalog/queries";
import { formatMoney } from "@/lib/pricing";

const FILTERS = [
  { key: "open", label: "Open", statuses: ["pending", "confirmed", "preparing", "ready"] },
  { key: "pending", label: "Pending", statuses: ["pending"] },
  { key: "preparing", label: "Preparing", statuses: ["confirmed", "preparing"] },
  { key: "ready", label: "Ready", statuses: ["ready"] },
  { key: "delivered", label: "Delivered", statuses: ["delivered"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { key: "all", label: "All", statuses: [] as string[] },
];

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const { db } = await requirePage("staff");
  const sp = await searchParams;
  const filter = FILTERS.find((f) => f.key === sp.status) ?? FILTERS[0];
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const settings = await getSettings();
  let query = db.from("orders").select("id, number, customer_name, customer_phone, fulfillment, scheduled_for, status, payment_status, total, created_at, order_items(quantity)").order("scheduled_for", { ascending: filter.key === "open" }).limit(200);
  if (filter.statuses.length) query = query.in("status", filter.statuses);
  if (q) query = query.or(`number.ilike.%${q.replace(/[%,()]/g, "")}%,customer_name.ilike.%${q.replace(/[%,()]/g, "")}%,customer_phone.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data: orders } = await query;
  const fmt = new Intl.DateTimeFormat(settings.locale, { timeZone: settings.timezone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <>
      <PageHeader eyebrow="Orders" title="Order queue" />
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Filter orders">
          {FILTERS.map((f) => (
            <Link key={f.key} href={`/admin/orders?status=${f.key}`} aria-current={f.key === filter.key ? "page" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider ${f.key === filter.key ? "bg-forest text-cream" : "bg-white ring-1 ring-ink/10"}`}>{f.label}</Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="status" value={filter.key} />
          <input name="q" defaultValue={q} placeholder="Number, name or phone" aria-label="Search orders" className="h-10 w-64 rounded-full bg-white px-4 text-sm ring-1 ring-ink/10 focus:outline-none focus:ring-2 focus:ring-forest-600" />
        </form>
      </div>
      <Card>
        {(orders ?? []).length === 0 ? <Empty>No orders here.</Empty> : (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead><tr className="text-[0.68rem] uppercase tracking-wider text-ink/45"><th className="px-2 py-2">Order</th><th className="px-2">Customer</th><th className="px-2">For</th><th className="px-2">Items</th><th className="px-2">Total</th><th className="px-2">Status</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {(orders ?? []).map((o) => (
                  <tr key={o.id} className="hover:bg-cream/50">
                    <td className="px-2 py-3"><Link href={`/admin/orders/${o.id}`} className="font-bold text-forest-600 hover:underline">{o.number}</Link></td>
                    <td className="px-2"><span className="font-semibold">{o.customer_name}</span><span className="block text-xs text-ink/50">{o.customer_phone}</span></td>
                    <td className="px-2"><span className="capitalize">{o.fulfillment}</span><span className="block text-xs text-ink/50">{fmt.format(new Date(o.scheduled_for))}</span></td>
                    <td className="px-2 tabular-nums">{(o.order_items as { quantity: number }[]).reduce((s, i) => s + i.quantity, 0)}</td>
                    <td className="px-2 font-semibold tabular-nums">{formatMoney(Number(o.total), settings.currency, settings.locale)}</td>
                    <td className="px-2"><span className="flex flex-wrap gap-1"><StatusPill status={o.status} /><PaymentPill status={o.payment_status} /></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
