import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { BagDrawer } from "@/components/bag/BagDrawer";
import { StoreProvider } from "@/components/site/StoreProvider";
import { getSettings } from "@/lib/catalog/queries";
import { T } from "@/components/i18n/T";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <StoreProvider value={{ currency: settings.currency, locale: settings.locale, brandName: settings.brandName }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">
        <T k="skip" />
      </a>
      <Navbar />
      <main id="main">{children}</main>
      <Footer />
      <BagDrawer />
    </StoreProvider>
  );
}
