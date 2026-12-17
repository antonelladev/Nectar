import type { Metadata } from "next";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { Card, Empty, Field, PageHeader, inputCls } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { getSettings } from "@/lib/catalog/queries";
import { addBlockedSlot, removeBlockedSlot, saveHours, saveScheduleConfig } from "@/app/admin/actions/store";
import { BlockedSlotForm } from "@/components/admin/BlockedSlotForm";

export const metadata: Metadata = { title: "Schedule" };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function SchedulePage() {
  const { db } = await requirePage("manager");
  const [{ data: hours }, { data: cfg }, { data: blocks }, settings] = await Promise.all([
    db.from("business_hours").select("*").order("weekday"),
    db.from("schedule_config").select("*").single(),
    db.from("blocked_slots").select("*").gte("ends_at", new Date().toISOString()).order("starts_at"),
    getSettings(),
  ]);
  const byDay = new Map((hours ?? []).map((h) => [h.weekday, h]));
  const fmt = new Intl.DateTimeFormat(settings.locale, { timeZone: settings.timezone, dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <PageHeader eyebrow={`Times shown in ${settings.timezone}`} title="Schedule" />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Opening hours">
          <ActionForm action={saveHours}>
            <ul className="space-y-2">
              {DAYS.map((name, d) => {
                const h = byDay.get(d);
                return (
                  <li key={d} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 rounded-xl bg-cream/50 px-3 py-2">
                    <label className="flex items-center gap-2 font-semibold"><input type="checkbox" name={`open_${d}`} defaultChecked={h?.is_open ?? false} /> {name}</label>
                    <input aria-label={`${name} opens`} type="time" name={`opens_${d}`} defaultValue={(h?.opens_at ?? "08:00").slice(0, 5)} className={`${inputCls} h-10 w-28`} />
                    <span className="text-ink/40">to</span>
                    <input aria-label={`${name} closes`} type="time" name={`closes_${d}`} defaultValue={(h?.closes_at ?? "20:00").slice(0, 5)} className={`${inputCls} h-10 w-28`} />
                  </li>
                );
              })}
            </ul>
            <div className="mt-4"><Submit>Save hours</Submit></div>
          </ActionForm>
        </Card>

        <Card title="Pickup rules">
          <ActionForm action={saveScheduleConfig} className="grid gap-4 sm:grid-cols-2">
            <Field label="Slot length (minutes)"><input name="slot_minutes" type="number" min={5} max={120} defaultValue={cfg?.slot_minutes} className={inputCls} /></Field>
            <Field label="Preparation lead time (minutes)"><input name="lead_minutes" type="number" min={0} max={600} defaultValue={cfg?.lead_minutes} className={inputCls} /></Field>
            <Field label="Orders per slot" hint="Slots close when full"><input name="capacity_per_slot" type="number" min={1} max={200} defaultValue={cfg?.capacity_per_slot} className={inputCls} /></Field>
            <Field label="Days ahead customers can book"><input name="days_ahead" type="number" min={0} max={30} defaultValue={cfg?.days_ahead} className={inputCls} /></Field>
            <div className="sm:col-span-2"><Submit>Save rules</Submit></div>
          </ActionForm>
        </Card>

        <Card title="Blocked times" className="xl:col-span-2">
          <p className="mb-4 text-sm text-ink/60">Block a holiday, a private event or a busy hour. Customers won&apos;t be able to pick those pickup times.</p>
          <BlockedSlotForm action={addBlockedSlot} timezone={settings.timezone} />
          <div className="mt-5">
            {blocks?.length ? (
              <ul className="divide-y divide-ink/5">
                {blocks.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <span><strong>{fmt.format(new Date(b.starts_at))}</strong> → {fmt.format(new Date(b.ends_at))}{b.reason ? ` · ${b.reason}` : ""}</span>
                    <ActionForm action={removeBlockedSlot}><input type="hidden" name="id" value={b.id} /><Submit variant="ghost">Remove</Submit></ActionForm>
                  </li>
                ))}
              </ul>
            ) : <Empty>No upcoming blocked times.</Empty>}
          </div>
        </Card>
      </div>
    </>
  );
}
