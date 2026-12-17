import { Hero } from "@/components/hero/Hero";
import { Intro } from "@/components/hero/Intro";
import { DrinkExplorer } from "@/components/explorer/DrinkExplorer";
import { Manifesto } from "@/components/home/Manifesto";
import { getCatalog, getContent, getPromotions, getUniverses } from "@/lib/catalog/queries";
import { SITE_URL } from "@/lib/env";

export default async function HomePage() {
  const [universes, catalog, intro, hero, explorer, manifesto, promotions] = await Promise.all([
    getUniverses(),
    getCatalog(),
    getContent<{ tagline?: string }>("home.intro"),
    getContent("home.hero"),
    getContent("home.explorer"),
    getContent("home.manifesto"),
    getPromotions(),
  ]);
  const signature = catalog.products.filter((p) => p.isFeatured);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: "NECTAR",
    url: SITE_URL,
    slogan: "Every sip, a new experience.",
    hasMenu: `${SITE_URL}/menu`,
    servesCuisine: ["Coffee", "Matcha", "Fruit drinks"],
  };

  return (
    <>
      <Intro tagline={intro.tagline ?? "EVERY SIP, A NEW EXPERIENCE."} />
      <Hero universes={universes} content={hero} />
      <DrinkExplorer products={signature} content={explorer} />
      <Manifesto content={manifesto} products={universes} promotion={promotions[0]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
