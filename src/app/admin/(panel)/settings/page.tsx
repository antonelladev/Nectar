import type { Metadata } from "next";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { savePaymentMethod, saveSettings } from "@/app/admin/actions/store";

export const metadata: Metadata = { title: "Settings" };

type PM = { id: string; slug: string; name: string; instructions: string | null; active: boolean; sort_order: number; kind: "in_person" | "bank_qr"; qr_image_url: string | null; qr_expires_on: string | null };

function PaymentFields({ m }: { m?: PM }) {
  return (
    <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr_2fr_80px_auto_auto]">
      <div className="grid items-end gap-3 md:col-span-6 md:grid-cols-[1fr_2fr_160px_auto]">
        <Field label="Type">
          <select name="kind" defaultValue={m?.kind ?? "in_person"} className={inputCls}>
            <option value="in_person">Paid in person</option>
            <option value="bank_qr">Bank QR (paid before we prepare)</option>
          </select>
        </Field>
        <Field label="Bank QR image" hint="Only for Bank QR. The QR from your bank app, as PNG, JPEG or WebP.">
          <input type="file" name="qr_file" accept="image/webp,image/png,image/jpeg" className="block w-full text-xs file:mr-2 file:rounded-full file:border-0 file:bg-forest file:px-3 file:py-2 file:text-[0.65rem] file:font-bold file:uppercase file:text-cream" />
        </Field>
        <Field label="QR expires on" hint={m?.qr_expires_on && m.qr_expires_on < new Date().toISOString().slice(0, 10) ? "Expired: upload a new QR" : "Hidden at checkout after this day"}>
          <input type="date" name="qr_expires_on" defaultValue={m?.qr_expires_on ?? ""} className={inputCls} />
        </Field>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {m?.qr_image_url ? <img src={m.qr_image_url} alt={`${m.name} QR`} className="h-16 w-16 rounded-lg bg-white object-contain ring-1 ring-ink/10" /> : <span />}
      </div>
      {m && <input type="hidden" name="id" value={m.id} />}
      <Field label="Name"><input name="name" required defaultValue={m?.name} className={inputCls} /></Field>
      <Field label="Slug"><input name="slug" required pattern="[a-z0-9\-]+" defaultValue={m?.slug} className={inputCls} /></Field>
      <Field label="Instructions for the customer"><input name="instructions" defaultValue={m?.instructions ?? ""} className={inputCls} /></Field>
      <Field label="Order"><input name="sort_order" type="number" min={0} defaultValue={m?.sort_order ?? 9} className={inputCls} /></Field>
      <Toggle name="active" label="Offered" defaultChecked={m?.active ?? true} />
      <Submit variant={m ? "ghost" : "dark"}>{m ? "Save" : "Add"}</Submit>
    </div>
  );
}

export default async function SettingsPage() {
  const { db } = await requirePage("owner");
  const [{ data: s }, { data: methods }] = await Promise.all([
    db.from("store_settings").select("*").single(),
    db.from("payment_methods").select("*").order("sort_order"),
  ]);
  const contact = (s?.contact ?? {}) as Record<string, string | null>;
  const social = (s?.social ?? {}) as Record<string, string | null>;

  return (
    <>
      <PageHeader eyebrow="Owner only" title="Settings" />
      <ActionForm action={saveSettings} className="grid gap-5 xl:grid-cols-2">
        <Card title="Store">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Brand name"><input name="brand_name" required defaultValue={s?.brand_name} className={inputCls} /></Field>
            <Field label="Tagline"><input name="tagline" defaultValue={s?.tagline} className={inputCls} /></Field>
            <Field label="Currency" hint="3-letter code: USD, BOB, EUR…"><input name="currency" required maxLength={3} defaultValue={s?.currency} className={`${inputCls} uppercase`} /></Field>
            <Field label="Locale" hint="Number and date format, e.g. en-US or es-BO"><input name="locale" required defaultValue={s?.locale} className={inputCls} /></Field>
            <Field label="Time zone" hint="e.g. America/La_Paz" className="sm:col-span-2"><input name="timezone" required defaultValue={s?.timezone} className={inputCls} /></Field>
          </div>
          <div className="mt-4"><Toggle name="ordering_open" label="Accept online orders" defaultChecked={s?.ordering_open ?? true} /></div>
        </Card>
        <Card title="Pickup & delivery">
          <div className="space-y-2">
            <Toggle name="pickup_enabled" label="Pickup" defaultChecked={s?.pickup_enabled ?? true} />
            <Toggle name="delivery_enabled" label="Delivery" defaultChecked={s?.delivery_enabled ?? false} />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Delivery fee"><input name="delivery_fee" type="number" step="0.01" min={0} defaultValue={s?.delivery_fee} className={inputCls} /></Field>
            <Field label="Minimum order for delivery"><input name="delivery_min_order" type="number" step="0.01" min={0} defaultValue={s?.delivery_min_order} className={inputCls} /></Field>
            <Field label="Delivery notes" className="sm:col-span-2"><input name="delivery_notes" defaultValue={s?.delivery_notes ?? ""} className={inputCls} /></Field>
          </div>
        </Card>
        <Card title="Contact & social">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone"><input name="phone" defaultValue={contact.phone ?? ""} className={inputCls} /></Field>
            <Field label="Email"><input name="email" type="email" defaultValue={contact.email ?? ""} className={inputCls} /></Field>
            <Field label="Address"><input name="address" defaultValue={contact.address ?? ""} className={inputCls} /></Field>
            <Field label="Hours note" hint="Shown in the footer"><input name="hours_note" defaultValue={contact.hours_note ?? ""} className={inputCls} /></Field>
            <Field label="Order alerts email" hint="Private. New orders and QR payment alerts go here (falls back to the contact email)."><input name="orders_email" type="email" defaultValue={contact.orders_email ?? ""} className={inputCls} /></Field>
            <Field label="Instagram URL"><input name="instagram" type="url" defaultValue={social.instagram ?? ""} className={inputCls} /></Field>
            <Field label="TikTok URL"><input name="tiktok" type="url" defaultValue={social.tiktok ?? ""} className={inputCls} /></Field>
            <Field label="Facebook URL"><input name="facebook" type="url" defaultValue={social.facebook ?? ""} className={inputCls} /></Field>
          </div>
        </Card>
        <div className="flex items-end"><Submit className="w-full">Save settings</Submit></div>
      </ActionForm>

      <Card title="Payment methods" className="mt-8">
        <p className="mb-4 text-sm text-ink/60">Paid in person methods are settled at pickup. Bank QR methods show your QR with the exact amount after the order is placed; the order stays on hold until you mark the payment as received.</p>
        <ul className="divide-y divide-ink/5">
          {(methods ?? []).map((m) => <li key={m.id} className="py-3"><ActionForm action={savePaymentMethod}><PaymentFields m={m} /></ActionForm></li>)}
          <li className="py-3"><ActionForm action={savePaymentMethod} resetOnSuccess><PaymentFields /></ActionForm></li>
        </ul>
      </Card>
    </>
  );
}
