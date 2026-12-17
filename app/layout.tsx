import type { Metadata } from "next";
import { Newsreader, Public_Sans } from "next/font/google";
import { DataStrip } from "@/components/ui/DataStrip";
import { Masthead } from "@/components/ui/Masthead";
import { SiteFooter } from "@/components/ui/SiteFooter";
import "./globals.css";

const serif = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});
const sans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lights On — nursing homes inside tonight's winter alerts",
  description:
    "Tonight's winter weather alerts, matched to nursing homes federal inspectors cited for emergency power or heat.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <a className="skip" href="#main">
          Skip to the main part
        </a>
        <DataStrip />
        <Masthead />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
