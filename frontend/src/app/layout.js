import "./globals.css";
import { Cormorant_Garamond, Inter, Great_Vibes, Alex_Brush } from "next/font/google";
import { site } from "@/config/site";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-cormorant", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const script = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-script", display: "swap" });
const logoFont = Alex_Brush({ subsets: ["latin"], weight: "400", variable: "--font-alex-brush", display: "swap" });

export const metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} – Premium Men's Unstitched Fabrics`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website", locale: "en_PK", images: ["/images/hero.jpg"] },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport = { themeColor: "#0a0908" };

import StoreProvider from "@/components/providers/StoreProvider";

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${script.variable} ${logoFont.variable}`}>
      <body><StoreProvider>{children}</StoreProvider></body>
    </html>
  );
}
