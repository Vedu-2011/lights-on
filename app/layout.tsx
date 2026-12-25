import type { Metadata } from "next";
import { DataStrip } from "@/components/ui/DataStrip";
import { Masthead } from "@/components/ui/Masthead";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { SITE_NAME, SITE_URL } from "@/lib/ui/page-meta";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  // Share cards (opengraph-image.tsx) need a full URL. Local runs use the live site's address too.
  metadataBase: new URL(SITE_URL),
  title: "Lights On — nursing homes inside tonight's winter alerts",
  description:
    "Tonight's winter weather alerts, matched to nursing homes federal inspectors cited for emergency power or supplies.",
  openGraph: { type: "website", siteName: SITE_NAME },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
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
