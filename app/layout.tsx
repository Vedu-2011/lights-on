import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lights On",
  description:
    "Tonight's winter storm warnings, matched to nursing homes cited for emergency power problems.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <main className="flex-1 mx-auto w-full max-w-3xl p-4">{children}</main>
        <footer className="p-4 text-sm text-muted">
          Not affiliated with CMS or the National Weather Service. In an emergency, call 911.
        </footer>
      </body>
    </html>
  );
}
