import Link from "next/link";
import { Suspense } from "react";
import { FindSearch } from "@/components/find/FindSearch";
import { Questions } from "@/components/find/Questions";
import { clampQuery } from "@/components/find/search";
import styles from "@/components/find/find.module.css";
import { pageMeta } from "@/lib/ui/page-meta";

export const metadata = pageMeta({
  title: "Find a home — Lights On",
  description:
    "Look up any Medicare and Medicaid nursing home by name, city or ZIP code, see whether CMS lists it as cited for emergency power or supplies, and get questions to ask about backup power.",
  path: "/find",
});

type Props = { searchParams: Promise<{ q?: string | string[] }> };

/**
 * Old links and the plain search form go to /find?q=… . Send those readers to the /search/<q> page, which works
 * without JavaScript. A page cannot send a 303 once it streams, so this uses a meta refresh (works with and without
 * JavaScript) plus a link. (/find used to be a route handler; the page now lives at the same address.)
 */
async function LegacyQuery({ searchParams }: Props) {
  const raw = (await searchParams).q;
  const q = clampQuery(Array.isArray(raw) ? (raw[0] ?? "") : (raw ?? "")).trim();
  if (q.length < 2) return null;
  const to = `/search/${encodeURIComponent(q)}`;
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${to}`} />
      <p className="sevkey" role="status">
        Taking you to the results… <Link href={to}>Open them now</Link>
      </p>
    </>
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <>
      <section className="title">
        <div className="wrap">
          <h1>Find a nursing home</h1>
          <p className="sub">
            Search every Medicare and Medicaid nursing home in the CMS file by name, city or ZIP code. Each result shows whether CMS
            lists the home as cited for emergency power or supplies, and its newest power or heat citation.
          </p>
          <Suspense fallback={null}>
            <LegacyQuery searchParams={searchParams} />
          </Suspense>
          <FindSearch />
        </div>
      </section>
      <div className={`wrap ${styles.page}`}>
        <Questions />
      </div>
    </>
  );
}
