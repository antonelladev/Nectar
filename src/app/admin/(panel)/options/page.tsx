import type { Metadata } from "next";
import Image from "next/image";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { deleteOption, saveGroup, saveOption } from "@/app/admin/actions/catalog";
import { formatMoney } from "@/lib/pricing";
import { getSettings } from "@/lib/catalog/queries";

export const metadata: Metadata = { title: "Customization" };

type Opt = { id: string; group_id: string; slug: string; name: string; price_delta: number; is_default: boolean; available: boolean; layer_image: string | null; layer_kind: string | null; meta: { scale?: number }; sort_order: number };
type Group = { id: string; slug: string; name: string; description: string | null; selection: "single" | "multiple"; required: boolean; max_select: number | null; sort_order: number; active: boolean; options: Opt[] };

function GroupFields({ g }: { g?: Group }) {
  return (
    <div className="grid items-end gap-3 md:grid-cols-4 xl:grid-cols-[1fr_1fr_130px_90px_80px_auto_auto_auto]">
      {g && <input type="hidden" name="id" value={g.id} />}
      <Field label="Name"><input name="name" required defaultValue={g?.name} className={inputCls} /></Field>
      <Field label="Slug"><input name="slug" required pattern="[a-z0-9\-]+" defaultValue={g?.slug} className={inputCls} /></Field>
      <Field label="Choice"><select name="selection" defaultValue={g?.selection ?? "single"} className={inputCls}><option value="single">Pick one</option><option value="multiple">Pick several</option></select></Field>
      <Field label="Max picks"><input name="max_select" type="number" min={1} max={20} defaultValue={g?.max_select ?? ""} className={inputCls} /></Field>
      <Field label="Order"><input name="sort_order" type="number" min={0} defaultValue={g?.sort_order ?? 99} className={inputCls} /></Field>
      <Toggle name="required" label="Required" defaultChecked={g?.required ?? false} />
      <Toggle name="active" label="Active" defaultChecked={g?.active ?? true} />
      <Submit>{g ? "Save group" : "Add group"}</Submit>
      <input type="hidden" name="description" value={g?.description ?? ""} />
    </div>
  );
}

function OptionFields({ o, groupId }: { o?: Opt; groupId: string }) {
  return (
    <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-[1fr_1fr_100px_120px_90px_1.2fr_70px_auto_auto_auto]">
      {o && <input type="hidden" name="id" value={o.id} />}
      <input type="hidden" name="group_id" value={groupId} />
      <input type="hidden" name="layer_image" value={o?.layer_image ?? ""} />
      <Field label="Option"><input name="name" required defaultValue={o?.name} className={inputCls} /></Field>
      <Field label="Slug"><input name="slug" required pattern="[a-z0-9\-]+" defaultValue={o?.slug} className={inputCls} /></Field>
      <Field label="Price +/-"><input name="price_delta" type="number" step="0.01" defaultValue={o?.price_delta ?? 0} className={inputCls} /></Field>
      <Field label="Preview layer">
        <select name="layer_kind" defaultValue={o?.layer_kind ?? ""} className={inputCls}>
          <option value="">None</option><option value="topping">Topping</option><option value="cream">Cream</option><option value="particles">Particles</option><option value="size">Size</option>
        </select>
      </Field>
      <Field label="Cup scale" hint="Sizes only"><input name="scale" type="number" step="0.01" min={0.5} max={1.5} defaultValue={o?.meta?.scale ?? ""} className={inputCls} /></Field>
      <Field label="Layer image"><input type="file" name="layer_file" accept="image/webp,image/png,image/avif" className="block w-full text-xs file:mr-2 file:rounded-full file:border-0 file:bg-forest file:px-3 file:py-2 file:text-[0.65rem] file:font-bold file:uppercase file:text-cream" /></Field>
      <Field label="Order"><input name="sort_order" type="number" min={0} defaultValue={o?.sort_order ?? 99} className={inputCls} /></Field>
      <Toggle name="is_default" label="Default" defaultChecked={o?.is_default ?? false} />
      <Toggle name="available" label="In stock" defaultChecked={o?.available ?? true} />
      <Submit variant={o ? "ghost" : "dark"}>{o ? "Save" : "Add option"}</Submit>
    </div>
  );
}

export default async function OptionsPage() {
  const { db } = await requirePage("manager");
  const [{ data }, settings] = await Promise.all([
    db.from("option_groups").select("*, options(*)").order("sort_order"),
    getSettings(),
  ]);
  const groups = (data ?? []) as Group[];
  return (
    <>
      <PageHeader eyebrow="Customizer" title="Customization" />
      <p className="-mt-4 mb-6 max-w-2xl text-sm text-ink/60">Prices here are what the server charges. The website never trusts a price sent by the browser: every order is re-priced from these values.</p>
      <div className="space-y-6">
        {groups.map((g) => (
          <Card key={g.id} title={g.name}>
            <ActionForm action={saveGroup}><GroupFields g={g} /></ActionForm>
            <ul className="mt-5 divide-y divide-ink/5 rounded-2xl bg-cream/40 px-4">
              {g.options.sort((a, b) => a.sort_order - b.sort_order).map((o) => (
                <li key={o.id} className="py-4">
                  <div className="mb-2 flex items-center gap-3 text-sm">
                    {o.layer_image && <Image src={o.layer_image} alt="" width={32} height={32} className="h-8 w-8 object-contain" />}
                    <strong>{o.name}</strong>
                    <span className="text-ink/55">{Number(o.price_delta) === 0 ? "Included" : `${Number(o.price_delta) > 0 ? "+" : "−"}${formatMoney(Math.abs(Number(o.price_delta)), settings.currency, settings.locale)}`}</span>
                  </div>
                  <ActionForm action={saveOption}><OptionFields o={o} groupId={g.id} /></ActionForm>
                  <ActionForm action={deleteOption} confirm={`Delete “${o.name}”? Past orders keep their record.`} className="mt-1">
                    <input type="hidden" name="id" value={o.id} />
                    <button type="submit" className="text-xs font-bold text-red-700 hover:underline">Delete option</button>
                  </ActionForm>
                </li>
              ))}
              <li className="py-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink/50">New option</p><ActionForm action={saveOption} resetOnSuccess><OptionFields groupId={g.id} /></ActionForm></li>
            </ul>
          </Card>
        ))}
        <Card title="New group"><ActionForm action={saveGroup} resetOnSuccess><GroupFields /></ActionForm></Card>
      </div>
    </>
  );
}
