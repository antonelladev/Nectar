import type { Metadata } from "next";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { deleteCategory, saveCategory } from "@/app/admin/actions/catalog";

export const metadata: Metadata = { title: "Categories" };

type Category = { id: string; slug: string; name: string; description: string | null; sort_order: number; active: boolean };

function CategoryFields({ c }: { c?: Category }) {
  return (
    <div className="grid items-end gap-3 md:grid-cols-[1.2fr_1fr_2fr_90px_auto_auto]">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label="Name"><input name="name" required defaultValue={c?.name} className={inputCls} /></Field>
      <Field label="Slug"><input name="slug" required pattern="[a-z0-9\-]+" defaultValue={c?.slug} className={inputCls} /></Field>
      <Field label="Description"><input name="description" defaultValue={c?.description ?? ""} className={inputCls} /></Field>
      <Field label="Order"><input name="sort_order" type="number" min={0} defaultValue={c?.sort_order ?? 99} className={inputCls} /></Field>
      <Toggle name="active" label="Visible" defaultChecked={c?.active ?? true} />
      <Submit>{c ? "Save" : "Add"}</Submit>
    </div>
  );
}

export default async function CategoriesPage() {
  const { db } = await requirePage("manager");
  const [{ data: cats }, { data: products }] = await Promise.all([
    db.from("categories").select("id, slug, name, description, sort_order, active").order("sort_order"),
    db.from("products").select("category_id").eq("archived", false),
  ]);
  const counts = new Map<string, number>();
  for (const p of products ?? []) if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);

  return (
    <>
      <PageHeader eyebrow="Menu structure" title="Categories" />
      <div className="space-y-5">
        <Card title="New category"><ActionForm action={saveCategory} resetOnSuccess><CategoryFields /></ActionForm></Card>
        <Card title="All categories">
          <ul className="divide-y divide-ink/5">
            {(cats ?? []).map((c) => (
              <li key={c.id} className="py-4">
                <ActionForm action={saveCategory}><CategoryFields c={c} /></ActionForm>
                <div className="mt-2 flex items-center gap-3 text-xs text-ink/50">
                  <span>{counts.get(c.id) ?? 0} product(s)</span>
                  <ActionForm action={deleteCategory} confirm={`Delete “${c.name}”? This cannot be undone.`} className="inline">
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className="font-bold text-red-700 hover:underline">Delete</button>
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
