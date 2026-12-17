import Image from "next/image";
import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { ButtonLink, Card, PageHeader } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { getSettings } from "@/lib/catalog/queries";
import { formatMoney } from "@/lib/pricing";
import { quickUpdateProduct, setArchived } from "@/app/admin/actions/products";

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const { db } = await requirePage("manager");
  const sp = await searchParams;
  const showArchived = sp.archived === "1";
  const [{ data: products, error }, settings] = await Promise.all([
    db.from("products").select("id, slug, name, subtitle, base_price, image_path, available, is_featured, archived, theme, categories!products_category_id_fkey(name)").eq("archived", showArchived).order("sort_order"),
    getSettings(),
  ]);
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return (
    <>
      <PageHeader eyebrow="Catalog" title="Products" actions={<>
        <ButtonLink href={showArchived ? "/admin/products" : "/admin/products?archived=1"} variant="ghost">{showArchived ? "Live products" : "Archived"}</ButtonLink>
        <ButtonLink href="/admin/products/new">+ New product</ButtonLink>
      </>} />
      <Card>
        <ul className="divide-y divide-ink/5">
          {(products ?? []).map((p, i) => {
            const theme = p.theme as { colors?: { primary?: string } };
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-4 py-3">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xl" style={{ background: theme.colors?.primary ?? "#294D32" }}>
                  {p.image_path && <Image src={p.image_path} alt="" fill sizes="56px" className="object-contain" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/products/${p.id}`} className="font-bold hover:underline">{p.name}</Link>
                  <p className="text-xs text-ink/50">{p.subtitle} · {(p.categories as unknown as { name: string } | null)?.name ?? "No category"}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider">
                    {p.is_featured && <span className="rounded-full bg-nectar/30 px-2 py-0.5">Hero</span>}
                    {!p.image_path && <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-800">No image</span>}
                    <span className={`rounded-full px-2 py-0.5 ${p.available ? "bg-emerald-100 text-emerald-900" : "bg-ink/10"}`}>{p.available ? "Available" : "Unavailable"}</span>
                  </div>
                </div>
                <p className="w-20 text-right font-semibold tabular-nums">{formatMoney(Number(p.base_price), settings.currency, settings.locale)}</p>
                <div className="flex items-center gap-1.5">
                  {!showArchived && <>
                    <ActionForm action={quickUpdateProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="move" value="up" /><button disabled={i === 0} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-ink/10 disabled:opacity-30" aria-label={`Move ${p.name} up`}>↑</button></ActionForm>
                    <ActionForm action={quickUpdateProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="move" value="down" /><button disabled={i === (products?.length ?? 0) - 1} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-ink/10 disabled:opacity-30" aria-label={`Move ${p.name} down`}>↓</button></ActionForm>
                    <ActionForm action={quickUpdateProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="available" value={String(!p.available)} /><button className="h-9 rounded-full px-3 text-xs font-bold ring-1 ring-ink/10">{p.available ? "Mark sold out" : "Mark available"}</button></ActionForm>
                  </>}
                  <ActionForm action={setArchived}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="archived" value={String(!showArchived)} /><button className="h-9 rounded-full px-3 text-xs font-bold ring-1 ring-ink/10">{showArchived ? "Restore" : "Archive"}</button></ActionForm>
                </div>
              </li>
            );
          })}
        </ul>
        {(products ?? []).length === 0 && <p className="py-6 text-center text-sm text-ink/50">No products.</p>}
      </Card>
    </>
  );
}
