import { notFound } from "next/navigation";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { ButtonLink, Card, PageHeader, PaymentPill, StatusPill } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { getSettings } from "@/lib/catalog/queries";
import { formatMoney } from "@/lib/pricing";
import { setOrderStatus, setPaymentStatus } from "@/app/admin/actions/orders";

const FLOW: Record<string, { next: string; label: string } | null> = {
  pending: { next: "confirmed", label: "Confirm order" },
  confirmed: { next: "preparing", label: "Mark as preparing" },
  preparing: { next: "ready", label: "Mark as ready" },
  ready: { next: "delivered", label: "Mark as delivered" },
  delivered: null,
  cancelled: null,
};

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const { db } = await requirePage("staff");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: o }, settings] = await Promise.all([
    db.from("orders").select("*, order_items(*, order_item_options(*)), order_events(*)").eq("id", id).maybeSingle(),
    getSettings(),
  ]);
  if (!o) notFound();
  const money = (n: number) => formatMoney(Number(n), settings.currency, settings.locale);
  const fmt = new Intl.DateTimeFormat(settings.locale, { timeZone: settings.timezone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const step = FLOW[o.status];
  type Item = { id: string; product_name: string; quantity: number; unit_price: number; line_total: number; order_item_options: { id: string; group_name: string; option_name: string; price_delta: number }[] };
  type Ev = { id: number; status: string; created_at: string };

  return (
    <>
      <PageHeader eyebrow="Order" title={o.number} actions={<ButtonLink href="/admin/orders" variant="ghost">← Back to queue</ButtonLink>} />
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <Card title="Items">
            <ul className="divide-y divide-ink/5">
              {(o.order_items as Item[]).map((i) => (
                <li key={i.id} className="py-3">
                  <div className="flex justify-between font-semibold"><span>{i.quantity} × {i.product_name}</span><span className="tabular-nums">{money(i.line_total)}</span></div>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {i.order_item_options.map((x) => <li key={x.id} className="rounded-full bg-cream px-2.5 py-1 text-xs"><span className="text-ink/45">{x.group_name}:</span> {x.option_name}{Number(x.price_delta) !== 0 && ` (${Number(x.price_delta) > 0 ? "+" : ""}${money(x.price_delta)})`}</li>)}
                  </ul>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-ink/55">Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
              {Number(o.delivery_fee) > 0 && <div className="flex justify-between"><dt className="text-ink/55">Delivery</dt><dd>{money(o.delivery_fee)}</dd></div>}
              <div className="flex justify-between text-lg font-bold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
            </dl>
          </Card>
          {o.notes && <Card title="Customer notes"><p className="whitespace-pre-wrap text-sm">{o.notes}</p></Card>}
        </div>
        <div className="space-y-5">
          {o.payment_kind === "bank_qr" && (
            <Card title="QR payment" actions={<PaymentPill status={o.payment_status} />}>
              {o.payment_status === "paid" ? (
                <>
                  <p className="text-sm">Received {o.paid_at ? fmt.format(new Date(o.paid_at)) : ""}. Amount: <strong>{money(o.total)}</strong>.</p>
                  {o.status === "pending" && (
                    <ActionForm action={setPaymentStatus} className="mt-3"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="payment" value="awaiting" /><Submit variant="ghost">Undo: not received</Submit></ActionForm>
                  )}
                </>
              ) : o.status === "cancelled" ? <p className="text-sm text-ink/55">Order cancelled before the payment was confirmed.</p> : (
                <>
                  <p className="text-sm">
                    {o.payment_status === "reported"
                      ? <>The customer says they paid{o.payment_reported_at ? ` (${fmt.format(new Date(o.payment_reported_at))})` : ""}. </>
                      : <>The customer has not reported a payment yet. </>}
                    Check your bank app for <strong>{money(o.total)}</strong> with the note <strong>{o.number}</strong>.
                  </p>
                  <ActionForm action={setPaymentStatus} className="mt-3"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="payment" value="paid" /><Submit>Payment received</Submit></ActionForm>
                  <p className="mt-2 text-xs text-ink/50">The order cannot be confirmed until the payment is marked as received.</p>
                </>
              )}
            </Card>
          )}
          <Card title="Status" actions={<StatusPill status={o.status} />}>
            {step ? (
              <div className="flex flex-wrap gap-2">
                <ActionForm action={setOrderStatus}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={step.next} /><Submit>{step.label}</Submit></ActionForm>
                <ActionForm action={setOrderStatus} confirm={`Cancel order ${o.number}? This cannot be undone.`}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value="cancelled" /><Submit variant="ghost">Cancel order</Submit></ActionForm>
              </div>
            ) : <p className="text-sm text-ink/55">This order is closed.</p>}
            <ol className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-sm">
              {(o.order_events as Ev[]).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => (
                <li key={e.id} className="flex justify-between"><span className="capitalize">{e.status}</span><span className="text-ink/50">{fmt.format(new Date(e.created_at))}</span></li>
              ))}
            </ol>
          </Card>
          <Card title="Customer">
            <p className="font-semibold">{o.customer_name}</p>
            <a className="text-sm text-forest-600 hover:underline" href={`tel:${o.customer_phone}`}>{o.customer_phone}</a>
            <dl className="mt-4 space-y-2 text-sm">
              <div><dt className="text-ink/50">{o.fulfillment === "pickup" ? "Pickup" : "Delivery"}</dt><dd className="font-semibold first-letter:uppercase">{fmt.format(new Date(o.scheduled_for))}</dd></div>
              {o.delivery_address && <div><dt className="text-ink/50">Address</dt><dd>{o.delivery_address}</dd></div>}
              <div><dt className="text-ink/50">Payment</dt><dd>{o.payment_method_name}</dd></div>
              <div><dt className="text-ink/50">Placed</dt><dd>{fmt.format(new Date(o.created_at))}</dd></div>
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
