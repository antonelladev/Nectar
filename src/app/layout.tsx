import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Instrument_Serif, Manrope } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import { LANG_BOOT_SCRIPT } from "@/lib/i18n/config";
import "./globals.css";

const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-big-shoulders", axes: ["opsz"], display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "NECTAR — Every sip, a new experience", template: "%s · NECTAR" },
  description:
    "NECTAR is a premium drink house of six flavour universes: matcha, caramel, strawberry, tropical, berry and mocha. Customize your drink and order for pickup.",
  applicationName: "NECTAR",
  keywords: ["NECTAR", "matcha latte", "iced coffee", "strawberry frappé", "bubble tea", "drinks to order", "custom drinks"],
  openGraph: { type: "website", siteName: "NECTAR", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#cfe38e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${display.variable} ${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        {/* Before first paint: the visitor's language (saved choice, else the browser's). */}
        <script dangerouslySetInnerHTML={{ __html: LANG_BOOT_SCRIPT }} />
        {/* Before first paint: hide the intro overlay for visitors who already saw it this session. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(sessionStorage.getItem("nectar-intro-seen"))document.documentElement.dataset.intro="seen"}catch(e){}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
