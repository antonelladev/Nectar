import Link from "next/link";
import { Card, PageHeader, StatusPill, Empty } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { getSettings } from "@/lib/catalog/queries";
import { formatMoney } from "@/lib/pricing";

export default async function Overview() {
  const { db, staff } = await requirePage("staff");
  const settings = await getSettings();
  const money = (n: number) => formatMoney(n, settings.currency, settings.locale);
  const tz = settings.timezone;
  const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  // start of "today" in the store timezone, as an ISO instant
  const { data: startRow } = await db.rpc("store_day_start", { p_day: todayKey });
  const dayStart = (startRow as string | null) ?? new Date(new Date().setHours(0, 0, 0, 0)).toISOString();

  const [today, pending, completed, allTime, items, recent] = await Promise.all([
    db.from("orders").select("total, status").gte("created_at", dayStart),
    db.from("orders").select("id", { count: "exact", head: true }).in("status", ["pending", "confirmed", "preparing", "ready"]),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "delivered"),
    db.from("orders").select("total").neq("status", "cancelled"),
    db.from("order_items").select("product_name, quantity, line_total, orders!inner(status)").neq("orders.status", "cancelled"),
    db.from("order_events").select("id, status, created_at, orders(number, customer_name)").order("created_at", { ascending: false }).limit(8),
  ]);
  const todayOrders = (today.data ?? []).filter((o) => o.status !== "cancelled");
  const todaySales = todayOrders.reduce((s, o) => s + Number(o.total), 0);
  const totalSales = (allTime.data ?? []).reduce((s, o) => s + Number(o.total), 0);
  const best = Object.values(
    (items.data ?? []).reduce<Record<string, { name: string; qty: number; revenue: number }>>((acc, i) => {
      const a = (acc[i.product_name] ??= { name: i.product_name, qty: 0, revenue: 0 });
      a.qty += i.quantity; a.revenue += Number(i.line_total);
      return acc;
    }, {}),
  ).sort((a, b) => b.qty - a.qty).slice(0, 5);
  const time = new Intl.DateTimeFormat(settings.locale, { timeZone: tz, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  const stats = [
    { label: "Orders today", value: String(todayOrders.length) },
    { label: "Sales today", value: money(todaySales) },
    { label: "Open orders", value: String(pending.count ?? 0), href: "/admin/orders?status=open" },
    { label: "Completed", value: String(completed.count ?? 0) },
    { label: "Total sales", value: money(totalSales) },
  ];

  return (
    <>
      <PageHeader eyebrow={`Hello, ${staff.displayName.split(" ")[0]}`} title="Overview" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => {
          const body = (<><p className="eyebrow text-ink/50">{s.label}</p><p className="display mt-2 text-4xl tabular-nums md:text-5xl">{s.value}</p></>);
          return s.href ? (
            <Link key={s.label} href={s.href} className="rounded-3xl bg-forest p-5 text-cream ring-1 ring-ink/5 transition hover:bg-forest-600 [&_.eyebrow]:text-cream/60">{body}</Link>
          ) : (
            <div key={s.label} className="rounded-3xl bg-white p-5 ring-1 ring-ink/5">{body}</div>
          );
        })}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card title="Best-selling drinks">
          {best.length === 0 ? <Empty>No sales yet.</Empty> : (
            <ol className="space-y-3">
              {best.map((b, i) => (
                <li key={b.name} className="flex items-center gap-4">
                  <span className="display w-6 text-2xl text-forest-600">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between text-sm font-semibold"><span>{b.name}</span><span className="tabular-nums">{b.qty} sold · {money(b.revenue)}</span></div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/5"><div className="h-full rounded-full bg-forest-600" style={{ width: `${(b.qty / best[0].qty) * 100}%` }} /></div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card title="Recent activity" actions={<Link href="/admin/orders" className="text-xs font-bold uppercase tracking-wider text-forest-600 hover:underline">All orders →</Link>}>
          {(recent.data ?? []).length === 0 ? <Empty>No activity yet.</Empty> : (
            <ul className="divide-y divide-ink/5">
              {(recent.data ?? []).map((e) => {
                const o = e.orders as unknown as { number: string; customer_name: string } | null;
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0 truncate"><span className="font-semibold">{o?.number}</span> <span className="text-ink/55">· {o?.customer_name}</span></span>
                    <span className="flex shrink-0 items-center gap-3"><StatusPill status={e.status} /><span className="text-xs text-ink/45">{time.format(new Date(e.created_at))}</span></span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
