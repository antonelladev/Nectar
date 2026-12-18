import "server-only";
import { esc, type Email } from "./send";
import { CONTENT_ES } from "@/lib/i18n/content-es";
import type { Lang } from "@/lib/i18n/config";

type Item = { name: string; quantity: number; line_total: number; options?: { name: string }[] };
export type OrderForEmail = {
  number: string; customer_name: string; customer_phone?: string | null; fulfillment: "pickup" | "delivery";
  scheduled_for: string; delivery_address?: string | null; notes?: string | null;
  payment_method: string; payment_kind?: string | null; total: number; items: Item[];
};
type Fmt = { money: (n: number) => string; when: (iso: string) => string };

const shell = (title: string, body: string) => `<!doctype html><html><body style="margin:0;background:#F5F0E3;font-family:Helvetica,Arial,sans-serif;color:#1B1B1B">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#294D32">NECTAR</p>
<h1 style="margin:0 0 18px;font-size:26px;line-height:1.15">${title}</h1>${body}
</div></body></html>`;

const itemsTable = (o: OrderForEmail, f: Fmt, lang: Lang = "en") => `<table style="width:100%;border-collapse:collapse;font-size:14px;background:#fff;border-radius:12px">
${o.items.map((i) => `<tr><td style="padding:10px 12px;border-bottom:1px solid #eee"><b>${i.quantity} × ${esc(i.name)}</b>${i.options?.length ? `<br><span style="color:#777;font-size:12px">${esc(i.options.map((x) => (lang === "es" ? CONTENT_ES[x.name] ?? x.name : x.name)).join(" · "))}</span>` : ""}</td><td style="padding:10px 12px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${esc(f.money(i.line_total))}</td></tr>`).join("")}
<tr><td style="padding:10px 12px"><b>Total</b></td><td style="padding:10px 12px;text-align:right"><b>${esc(f.money(o.total))}</b></td></tr></table>`;

const button = (href: string, label: string) =>
  `<p style="margin:22px 0"><a href="${esc(href)}" style="display:inline-block;background:#294D32;color:#F5F0E3;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">${esc(label)}</a></p>`;

/** To the store: a new order arrived. */
export function newOrderEmail(o: OrderForEmail, adminUrl: string, f: Fmt): Omit<Email, "to"> {
  const qr = o.payment_kind === "bank_qr";
  const lines = [
    `${o.fulfillment === "pickup" ? "Pickup" : "Delivery"}: ${f.when(o.scheduled_for)}`,
    o.delivery_address ? `Address: ${o.delivery_address}` : "",
    `Customer: ${o.customer_name}${o.customer_phone ? ` · ${o.customer_phone}` : ""}`,
    `Payment: ${o.payment_method}${qr ? " (QR: check your bank before confirming)" : ""}`,
    o.notes ? `Notes: ${o.notes}` : "",
  ].filter(Boolean);
  return {
    subject: `New order ${o.number} · ${f.money(o.total)}`,
    text: `New order ${o.number}\n\n${lines.join("\n")}\n\n${o.items.map((i) => `${i.quantity} x ${i.name} — ${f.money(i.line_total)}`).join("\n")}\nTotal: ${f.money(o.total)}\n\n${adminUrl}`,
    html: shell(`New order ${esc(o.number)}`, `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${lines.map(esc).join("<br>")}</p>${itemsTable(o, f)}${button(adminUrl, "Open in the panel")}`),
  };
}

/** To the customer: the QR payment arrived and the order goes ahead. Written in the language they used on the site. */
export function paymentReceivedEmail(o: OrderForEmail, orderUrl: string, f: Fmt, lang: Lang = "en"): Omit<Email, "to"> {
  const first = o.customer_name.split(" ")[0];
  if (lang === "es") {
    const when = `${o.fulfillment === "pickup" ? "Recojo" : "Delivery"}: ${f.when(o.scheduled_for)}`;
    return {
      subject: `Pago recibido · pedido ${o.number}`,
      text: `Hola ${first}:\n\nRecibimos tu pago de ${f.money(o.total)} por el pedido ${o.number}. Ya estamos preparando tus bebidas.\n${when}\n\nMira tu pedido: ${orderUrl}\n\nNECTAR`,
      html: shell("Tu pago llegó", `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">Hola ${esc(first)}, recibimos tu pago de <b>${esc(f.money(o.total))}</b> por el pedido <b>${esc(o.number)}</b>. Ya estamos preparando tus bebidas.<br>${esc(when)}</p>${itemsTable(o, f, "es")}${button(orderUrl, "Ver mi pedido")}`),
    };
  }
  const when = `${o.fulfillment === "pickup" ? "Pickup" : "Delivery"}: ${f.when(o.scheduled_for)}`;
  return {
    subject: `Payment received · order ${o.number}`,
    text: `Hi ${first},\n\nWe received your payment of ${f.money(o.total)} for order ${o.number}. We're getting your drinks ready.\n${when}\n\nSee your order: ${orderUrl}\n\nNECTAR`,
    html: shell("Your payment arrived", `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">Hi ${esc(first)}, we received your payment of <b>${esc(f.money(o.total))}</b> for order <b>${esc(o.number)}</b>. We're getting your drinks ready.<br>${esc(when)}</p>${itemsTable(o, f)}${button(orderUrl, "See your order")}`),
  };
}

/** To the store: the customer says they paid by QR. */
export function paymentReportedEmail(o: OrderForEmail, adminUrl: string, f: Fmt): Omit<Email, "to"> {
  return {
    subject: `QR payment to check · ${o.number} · ${f.money(o.total)}`,
    text: `${o.customer_name} says they paid ${f.money(o.total)} for order ${o.number}. Check your bank for a transfer with the note ${o.number}, then tap "Payment received".\n\n${adminUrl}`,
    html: shell("A customer says they paid", `<p style="margin:0 0 16px;font-size:15px;line-height:1.6"><b>${esc(o.customer_name)}</b> says they paid <b>${esc(f.money(o.total))}</b> for order <b>${esc(o.number)}</b>. Check your bank for a transfer with the note <b>${esc(o.number)}</b>, then tap “Payment received”.</p>${button(adminUrl, "Open in the panel")}`),
  };
}

/** To the customer: we got the order. QR orders are reminded that we prepare once the payment arrives. */
export function orderReceivedEmail(o: OrderForEmail, orderUrl: string, f: Fmt, lang: Lang = "en"): Omit<Email, "to"> {
  const first = o.customer_name.split(" ")[0];
  const qr = o.payment_kind === "bank_qr";
  if (lang === "es") {
    const method = CONTENT_ES[o.payment_method] ?? o.payment_method;
    const when = `${o.fulfillment === "pickup" ? "Recojo" : "Delivery"}: ${f.when(o.scheduled_for)}`;
    const next = qr
      ? `Si todavía no pagaste, abre tu pedido para ver nuestro QR y pagar ${f.money(o.total)}. Empezamos a prepararlo cuando llegue el pago.`
      : `Pago: ${method}.`;
    return {
      subject: `Recibimos tu pedido ${o.number}`,
      text: `Hola ${first}:\n\nGracias por tu pedido ${o.number}.\n${when}\n${next}\n\n${o.items.map((i) => `${i.quantity} x ${i.name} — ${f.money(i.line_total)}`).join("\n")}\nTotal: ${f.money(o.total)}\n\nMira tu pedido: ${orderUrl}\n\nNECTAR`,
      html: shell(`¡Gracias, ${esc(first)}!`, `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">Recibimos tu pedido <b>${esc(o.number)}</b>.<br>${esc(when)}<br>${esc(next)}</p>${itemsTable(o, f, "es")}${button(orderUrl, qr ? "Ver mi pedido y el QR" : "Ver mi pedido")}`),
    };
  }
  const when = `${o.fulfillment === "pickup" ? "Pickup" : "Delivery"}: ${f.when(o.scheduled_for)}`;
  const next = qr
    ? `If you haven't paid yet, open your order to see our QR and pay ${f.money(o.total)}. We start preparing once the payment arrives.`
    : `Payment: ${o.payment_method}.`;
  return {
    subject: `We got your order ${o.number}`,
    text: `Hi ${first},\n\nThanks for your order ${o.number}.\n${when}\n${next}\n\n${o.items.map((i) => `${i.quantity} x ${i.name} — ${f.money(i.line_total)}`).join("\n")}\nTotal: ${f.money(o.total)}\n\nSee your order: ${orderUrl}\n\nNECTAR`,
    html: shell(`Thanks, ${esc(first)}!`, `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">We got your order <b>${esc(o.number)}</b>.<br>${esc(when)}<br>${esc(next)}</p>${itemsTable(o, f)}${button(orderUrl, qr ? "See your order and QR" : "See your order")}`),
  };
}
