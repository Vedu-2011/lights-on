import type { Metadata } from "next";
import { Barlow, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import { DataStrip } from "@/components/ui/DataStrip";
import { Masthead } from "@/components/ui/Masthead";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { Motion } from "@/components/motion/Motion";
import { MOTION_HEAD_SCRIPT } from "@/components/motion/head-script";
import "./globals.css";

/** The storm board: condensed capitals for the board, Barlow for reading, mono for every time and data date. */
const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-barlow-condensed",
  display: "swap",
});
const sans = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-barlow",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  // Share cards (opengraph-image.tsx) need a full URL. Local runs use the live site's address too.
  metadataBase: new URL("https://lights-on-theta.vercel.app"),
  title: "Lights On — nursing homes inside tonight's winter alerts",
  description:
    "Tonight's winter weather alerts, matched to nursing homes federal inspectors cited for emergency power or supplies.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Sets html.motion before first paint (skipped for reduced motion), so the hero intro never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_HEAD_SCRIPT }} />
      </head>
      <body>
        <Motion />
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
