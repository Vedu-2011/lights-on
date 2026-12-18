import type { Metadata } from "next";
import { Newsreader, Public_Sans } from "next/font/google";
import { DataStrip } from "@/components/ui/DataStrip";
import { Masthead } from "@/components/ui/Masthead";
import { SiteFooter } from "@/components/ui/SiteFooter";
import "./globals.css";

const serif = Newsreader({
  subsets: ["latin"],
  style: ["normal"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});
/** Italic is only used for quoted CMS rule text lower on the home pages, so it is not preloaded. */
const serifItalic = Newsreader({
  subsets: ["latin"],
  style: ["italic"],
  variable: "--font-newsreader-italic",
  display: "swap",
  preload: false,
});
const sans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata: Metadata = {
  // Share cards (opengraph-image.tsx) need a full URL. Local runs use the live site's address too.
  metadataBase: new URL("https://lights-on-theta.vercel.app"),
  title: "Lights On — nursing homes inside tonight's winter alerts",
  description:
    "Tonight's winter weather alerts, matched to nursing homes federal inspectors cited for emergency power or emergency supplies.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${serifItalic.variable} ${sans.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to the main part
        </a>
        <DataStrip />
        <Masthead />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
