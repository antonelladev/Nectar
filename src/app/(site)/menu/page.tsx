import type { Metadata } from "next";
import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { getCatalog } from "@/lib/catalog/queries";

export const metadata: Metadata = {
  title: "Menu",
  description: "The full NECTAR menu: matcha, specialty coffee, fruit coolers, seasonal specials, desserts and bites. Customize any drink and order for pickup.",
  alternates: { canonical: "/menu" },
};

export default async function MenuPage() {
  const { products, categories } = await getCatalog();
  return (
    <div className="bg-cream pt-28 md:pt-36">
      <header className="mx-auto max-w-[1600px] px-5 pb-8 md:px-10">
        <p className="eyebrow text-forest-600">The menu</p>
        <h1 className="mt-3 text-[clamp(3.5rem,11vw,10rem)] leading-[0.84]">
          <span className="display block">Pick a universe.</span>
          <span className="serif-accent block text-forest-600">Make it yours.</span>
        </h1>
      </header>
      <MenuBrowser products={products} categories={categories} />
    </div>
  );
}
