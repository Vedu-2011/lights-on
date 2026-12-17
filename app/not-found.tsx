import Link from "next/link";
import { SearchForm } from "@/components/ui/SearchPage";

export const metadata = { title: "Page not found — Lights On" };

/** Shown for unknown CMS numbers, unknown county codes and any other link that goes nowhere. Real 404 status. */
export default function NotFound() {
  return (
    <section className="title">
      <div className="wrap">
        <p className="crumb">
          <Link href="/">Tonight</Link>
        </p>
        <h1>I could not find that page</h1>
        <p className="sub">
          The link may have a typo, or the nursing home or county code is not in the CMS file. Search for a home by name,
          city or ZIP, or go back to <Link href="/">tonight&apos;s list</Link>.
        </p>
        <SearchForm q="" />
      </div>
    </section>
  );
}
