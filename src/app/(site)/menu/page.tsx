import type { Metadata } from "next";
import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { getCatalog } from "@/lib/catalog/queries";
import { T } from "@/components/i18n/T";

export const metadata: Metadata = {
  title: "Menu",
  description: "The full NECTAR menu: matcha, specialty coffee, fruit coolers, seasonal specials, desserts and bites. Customize any drink and order for pickup.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage() {
  const { products, categories } = await getCatalog();
  return (
    <div className="bg-cream pt-24 md:pt-36">
      <header className="mx-auto max-w-[1600px] px-5 pb-5 md:px-10 md:pb-8">
        <p className="eyebrow text-forest-600"><T k="menu.eyebrow" /></p>
        <h1 className="mt-2 text-[clamp(2.6rem,11vw,10rem)] leading-[0.86] md:mt-3">
          <span className="display block"><T k="menu.title" /></span>
          <span className="serif-accent block text-forest-600"><T k="menu.accent" /></span>
        </h1>
      </header>
      <MenuBrowser products={products} categories={categories} />
    </div>
  );
}
