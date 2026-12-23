import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { DataStrip } from "@/components/ui/DataStrip";
import { Masthead } from "@/components/ui/Masthead";
import { SiteFooter } from "@/components/ui/SiteFooter";
import "./globals.css";

/** One family in two widths: condensed for headlines and numbers, normal for reading. */
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });
const text = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-text", display: "swap" });
/** Italic is only used for quoted CMS rule text lower on the home pages, so it is not preloaded. */
const italic = Barlow({ subsets: ["latin"], weight: ["400"], style: ["italic"], variable: "--font-text-italic", display: "swap", preload: false });

export const metadata: Metadata = {
  // Share cards (opengraph-image.tsx) need a full URL. Local runs use the live site's address too.
  metadataBase: new URL("https://lights-on-theta.vercel.app"),
  title: "Lights On — nursing homes inside tonight's winter alerts",
  description:
    "Tonight's winter weather alerts, matched to nursing homes federal inspectors cited for emergency power or supplies.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${text.variable} ${italic.variable}`}>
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
