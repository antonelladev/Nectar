import Image from "next/image";
import { notFound } from "next/navigation";
import { ActionForm, Submit } from "@/components/admin/ActionForm";
import { ParticleEditor } from "@/components/admin/ParticleEditor";
import { ButtonLink, Card, Field, PageHeader, Toggle, inputCls } from "@/components/admin/ui";
import { requirePage } from "@/lib/admin/auth";
import { normalizeTheme } from "@/lib/catalog/theme";
import { saveProduct } from "@/app/admin/actions/products";

const BACKGROUNDS = ["matcha", "caramel", "strawberry", "tropical", "berry"].map((n) => `/assets/backgrounds/${n}-bg.webp`);

export default async function ProductEditor({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { db } = await requirePage("manager");
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [productRes, categories, groups, links, excluded, extraCats, ingredients] = await Promise.all([
    isNew ? Promise.resolve({ data: null }) : db.from("products").select("*").eq("id", id).maybeSingle(),
    db.from("categories").select("id, name").order("sort_order"),
    db.from("option_groups").select("id, name, slug, options(id, name, sort_order)").order("sort_order"),
    isNew ? Promise.resolve({ data: [] }) : db.from("product_option_groups").select("group_id").eq("product_id", id),
    isNew ? Promise.resolve({ data: [] }) : db.from("product_excluded_options").select("option_id").eq("product_id", id),
    isNew ? Promise.resolve({ data: [] }) : db.from("product_extra_categories").select("category_id").eq("product_id", id),
    db.from("ingredients").select("name, image_path").not("image_path", "is", null).order("name"),
  ]);
  const p = productRes.data;
  if (!isNew && !p) notFound();
  const theme = normalizeTheme(p?.theme ?? {}, p?.name ?? "New");
  const offered = new Set((links.data ?? []).map((l) => l.group_id));
  const excludedSet = new Set((excluded.data ?? []).map((x) => x.option_id));
  const extraSet = new Set((extraCats.data ?? []).map((x) => x.category_id));
  const library = (ingredients.data ?? []).map((i) => ({ name: i.name, src: i.image_path as string }));

  return (
    <>
      <PageHeader eyebrow={isNew ? "New product" : "Edit product"} title={p?.name ?? "New product"} actions={<>
        {p && <ButtonLink href={`/drinks/${p.slug}`} variant="ghost">View on site ↗</ButtonLink>}
        <ButtonLink href="/admin/products" variant="ghost">← All products</ButtonLink>
      </>} />
      {sp.created && <p className="mb-5 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">Product created. It is live on the website.</p>}

      <ActionForm action={saveProduct} className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="space-y-5">
          <Card title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name"><input name="name" required defaultValue={p?.name} className={inputCls} /></Field>
              <Field label="URL slug" hint="Used in /drinks/…"><input name="slug" required pattern="[a-z0-9\-]+" defaultValue={p?.slug} className={inputCls} /></Field>
              <Field label="Subtitle" hint="e.g. Iced Matcha Latte"><input name="subtitle" defaultValue={p?.subtitle ?? ""} className={inputCls} /></Field>
              <Field label="Headline"><input name="headline" defaultValue={p?.headline ?? ""} className={inputCls} /></Field>
              <Field label="Short description" className="sm:col-span-2"><textarea name="description" required rows={2} defaultValue={p?.description} className={`${inputCls} h-auto py-2.5`} /></Field>
              <Field label="Long description" className="sm:col-span-2"><textarea name="long_description" rows={4} defaultValue={p?.long_description ?? ""} className={`${inputCls} h-auto py-2.5`} /></Field>
              <Field label="Ingredients" hint="Comma separated"><input name="ingredients" defaultValue={(p?.ingredients ?? []).join(", ")} className={inputCls} /></Field>
              <Field label="Tags" hint="e.g. bestseller, new, seasonal"><input name="tags" defaultValue={(p?.tags ?? []).join(", ")} className={inputCls} /></Field>
            </div>
          </Card>

          <Card title="Flavour universe">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Giant word"><input name="word" required maxLength={14} defaultValue={theme.word} className={`${inputCls} uppercase`} /></Field>
              <Field label="Float (px)"><input name="float" type="number" min={0} max={40} defaultValue={theme.motion.float} className={inputCls} /></Field>
              <Field label="Entrance">
                <select name="enter" defaultValue={theme.motion.enter} className={inputCls}><option value="rise">Rise</option><option value="swirl">Swirl</option><option value="burst">Burst</option></select>
              </Field>
              <input type="hidden" name="tilt" value={theme.motion.tilt} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {(["primary", "secondary", "accent", "text", "surface"] as const).map((k) => (
                <Field key={k} label={k}>
                  <input type="color" name={k} defaultValue={theme.colors[k]} className="h-11 w-full cursor-pointer rounded-xl ring-1 ring-ink/10" />
                </Field>
              ))}
            </div>
            <div className="mt-5">
              <p className="mb-2 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink/55">Ingredient particles</p>
              <ParticleEditor initial={theme.particles} library={library} />
            </div>
          </Card>

          <Card title="Customization">
            <p className="mb-3 text-sm text-ink/55">Choose which option groups this product offers, and untick options that don&apos;t apply.</p>
            <div className="grid gap-3 md:grid-cols-2">
              {(groups.data ?? []).map((g) => (
                <fieldset key={g.id} className="rounded-2xl bg-cream/50 p-4">
                  <legend className="sr-only">{g.name}</legend>
                  <label className="flex items-center gap-2 font-bold"><input type="checkbox" name="groups" value={g.id} defaultChecked={isNew || offered.has(g.id)} /> {g.name}</label>
                  <ul className="mt-2 space-y-1 pl-6 text-sm">
                    {(g.options as { id: string; name: string; sort_order: number }[]).sort((a, b) => a.sort_order - b.sort_order).map((o) => (
                      <li key={o.id}>
                        {/* Checked = offered; unchecked options are stored as exclusions by the action. */}
                        <label className="flex items-center gap-2"><input type="checkbox" name="offered_option" value={o.id} defaultChecked={!excludedSet.has(o.id)} /> {o.name}</label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
              ))}
            </div>
            {(groups.data ?? []).flatMap((g) => (g.options as { id: string }[]).map((o) => <input key={o.id} type="hidden" name="all_options" value={o.id} />))}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Photo">
            <div className="relative mx-auto aspect-[895/1120] w-48 overflow-hidden rounded-2xl" style={{ background: `radial-gradient(circle at 50% 35%, ${theme.colors.secondary}, ${theme.colors.primary})` }}>
              {p?.image_path ? <Image src={p.image_path} alt="" fill sizes="192px" className="object-contain" /> : <span className="absolute inset-0 grid place-items-center p-4 text-center text-xs font-semibold text-white/80">No photo yet. Products without a photo are not shown in the hero and can&apos;t be ordered.</span>}
            </div>
            <input type="hidden" name="image_path" value={p?.image_path ?? ""} />
            <Field label="Upload new photo" hint="Transparent PNG/WebP, 895×1120 recommended, max 5 MB" className="mt-4">
              <input type="file" name="image_file" accept="image/webp,image/png,image/jpeg,image/avif" className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-forest file:px-4 file:py-2 file:text-xs file:font-bold file:uppercase file:text-cream" />
            </Field>
          </Card>
          <Card title="Price & visibility">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Base price"><input name="base_price" type="number" step="0.01" min={0} required defaultValue={p?.base_price ?? ""} className={inputCls} /></Field>
              <Field label="Calories (medium)"><input name="calories" type="number" min={0} defaultValue={p?.calories ?? ""} className={inputCls} /></Field>
              <Field label="Category">
                <select name="category_id" defaultValue={p?.category_id ?? ""} className={inputCls}>
                  <option value="">No category</option>
                  {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Sort order"><input name="sort_order" type="number" min={0} defaultValue={p?.sort_order ?? 99} className={inputCls} /></Field>
            </div>
            <div className="mt-4 space-y-2">
              <Toggle name="available" label="Available to order" defaultChecked={p?.available ?? true} />
              <Toggle name="is_featured" label="Show in the hero (featured universe)" defaultChecked={p?.is_featured ?? false} />
              <Toggle name="is_customizable" label="Customizable" defaultChecked={p?.is_customizable ?? true} />
            </div>
            <fieldset className="mt-4">
              <legend className="mb-2 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink/55">Also list in</legend>
              <div className="flex flex-wrap gap-2">
                {(categories.data ?? []).map((c) => (
                  <label key={c.id} className="flex items-center gap-1.5 rounded-full bg-cream/60 px-3 py-1.5 text-xs font-semibold ring-1 ring-ink/10"><input type="checkbox" name="extra_categories" value={c.id} defaultChecked={extraSet.has(c.id)} /> {c.name}</label>
                ))}
              </div>
            </fieldset>
          </Card>
          <Card title="Atmosphere background">
            <Field label="Background image">
              <select name="background" defaultValue={theme.background ?? ""} className={inputCls}>
                <option value="">None (colour gradient only)</option>
                {[...new Set([...BACKGROUNDS, ...(theme.background ? [theme.background] : [])])].map((b) => <option key={b} value={b}>{b.split("/").pop()}</option>)}
              </select>
            </Field>
            <Field label="…or upload a new one" className="mt-3"><input type="file" name="background_file" accept="image/webp,image/png,image/jpeg,image/avif" className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-forest file:px-4 file:py-2 file:text-xs file:font-bold file:uppercase file:text-cream" /></Field>
          </Card>
          <div className="sticky bottom-4 rounded-3xl bg-forest p-4 shadow-2xl">
            <Submit className="w-full bg-nectar text-ink hover:bg-nectar">{isNew ? "Create product" : "Save changes"}</Submit>
          </div>
        </div>
      </ActionForm>
    </>
  );
}
