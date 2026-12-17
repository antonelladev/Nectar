import type { Metadata } from "next";
import Image from "next/image";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { deletePromotion, saveContentBlock, savePromotion } from "@/app/admin/actions/store";

export const metadata: Metadata = { title: "Content" };

const SECTIONS: Record<string, string> = {
  "home.intro": "Intro animation", "home.hero": "Home · hero", "home.explorer": "Home · drink explorer", "home.manifesto": "Home · manifesto",
  "story.intro": "Our Story · intro", "story.philosophy": "Our Story · philosophy", "story.quality": "Our Story · quality",
  "story.ingredients": "Our Story · ingredients", "story.values": "Our Story · values", footer: "Footer",
};
const label = (k: string) => k.replace(/_/g, " ");

type Promo = { id: string; title: string; body: string | null; image_path: string | null; cta_label: string | null; cta_href: string | null; starts_at: string | null; ends_at: string | null; active: boolean; sort_order: number };
const toLocal = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");

function PromoFields({ p }: { p?: Promo }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {p && <input type="hidden" name="id" value={p.id} />}
      <input type="hidden" name="image_path" value={p?.image_path ?? ""} />
      <Field label="Title"><input name="title" required defaultValue={p?.title} className={inputCls} /></Field>
      <Field label="Text"><input name="body" defaultValue={p?.body ?? ""} className={inputCls} /></Field>
      <Field label="Button label"><input name="cta_label" defaultValue={p?.cta_label ?? ""} className={inputCls} /></Field>
      <Field label="Button link" hint="A page on this site, e.g. /menu"><input name="cta_href" defaultValue={p?.cta_href ?? ""} className={inputCls} /></Field>
      <Field label="Starts (UTC)"><input name="starts_at" type="datetime-local" defaultValue={toLocal(p?.starts_at ?? null)} className={inputCls} /></Field>
      <Field label="Ends (UTC)"><input name="ends_at" type="datetime-local" defaultValue={toLocal(p?.ends_at ?? null)} className={inputCls} /></Field>
      <Field label="Image"><input type="file" name="image_file" accept="image/webp,image/png,image/jpeg,image/avif" className="block w-full text-xs file:mr-2 file:rounded-full file:border-0 file:bg-forest file:px-3 file:py-2 file:text-[0.65rem] file:font-bold file:uppercase file:text-cream" /></Field>
      <div className="flex items-end gap-3">
        <Field label="Order" className="w-24"><input name="sort_order" type="number" min={0} defaultValue={p?.sort_order ?? 0} className={inputCls} /></Field>
        <Toggle name="active" label="Active" defaultChecked={p?.active ?? true} />
      </div>
      <div className="md:col-span-2"><Submit>{p ? "Save promotion" : "Add promotion"}</Submit></div>
    </div>
  );
}

export default async function ContentPage() {
  const { db } = await requirePage("manager");
  const [{ data: blocks }, { data: promos }] = await Promise.all([
    db.from("content_blocks").select("key, data, updated_at").order("key"),
    db.from("promotions").select("*").order("sort_order"),
  ]);
  const rank = (k: string) => { const i = Object.keys(SECTIONS).indexOf(k); return i < 0 ? 99 : i; };
  const ordered = (blocks ?? []).sort((a, b) => rank(a.key) - rank(b.key));

  return (
    <>
      <PageHeader eyebrow="Website copy" title="Content" />
      <div className="grid gap-5 xl:grid-cols-2">
        {ordered.map((b) => (
          <Card key={b.key} title={SECTIONS[b.key] ?? b.key}>
            <ActionForm action={saveContentBlock} className="space-y-3">
              <input type="hidden" name="key" value={b.key} />
              {Object.entries(b.data as Record<string, unknown>).map(([k, v]) =>
                typeof v === "string" ? (
                  <Field key={k} label={label(k)}>
                    {v.length > 70 ? <textarea name={`f.${k}`} rows={3} defaultValue={v} className={`${inputCls} h-auto py-2.5`} /> : <input name={`f.${k}`} defaultValue={v} className={inputCls} />}
                  </Field>
                ) : (
                  <Field key={k} label={label(k)} hint="List: edit the text between quotes, keep the brackets and commas.">
                    <textarea name={`j.${k}`} rows={6} defaultValue={JSON.stringify(v, null, 2)} className={`${inputCls} h-auto py-2.5 font-mono text-xs`} spellCheck={false} />
                  </Field>
                ),
              )}
              <Submit>Save</Submit>
            </ActionForm>
          </Card>
        ))}
      </div>

      <h2 className="display mb-4 mt-12 text-4xl">Promotions</h2>
      <div className="grid gap-5 xl:grid-cols-2">
        {(promos ?? []).map((p) => (
          <Card key={p.id} title={p.title} actions={p.image_path ? <Image src={p.image_path} alt="" width={48} height={48} className="h-12 w-12 rounded-xl object-cover" /> : undefined}>
            <ActionForm action={savePromotion}><PromoFields p={p} /></ActionForm>
            <ActionForm action={deletePromotion} confirm={`Delete “${p.title}”?`} className="mt-2">
              <input type="hidden" name="id" value={p.id} />
              <button type="submit" className="text-xs font-bold text-red-700 hover:underline">Delete promotion</button>
            </ActionForm>
          </Card>
        ))}
        <Card title="New promotion"><ActionForm action={savePromotion} resetOnSuccess><PromoFields /></ActionForm></Card>
      </div>
    </>
  );
}
