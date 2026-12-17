import Link from "next/link";
import { Suspense } from "react";
import { citationsFor, dataSource, formatCount, plural, searchHomes, titleCase } from "@/lib/data";
import { homeStatus } from "@/lib/ui/status";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export const metadata = { title: "Find a home — Lights On" };

const MAX_QUERY = 80;

function Form({ q }: { q: string }) {
  return (
    <form action="/search" method="get" role="search" className="field" style={{ marginTop: 24 }}>
      <label htmlFor="q" className="sr-only">
        Home name, city or ZIP code
      </label>
      <input id="q" name="q" type="search" defaultValue={q} placeholder="Home name, city or ZIP" maxLength={MAX_QUERY} autoComplete="off" />
      <button className="btn" type="submit">
        Search
      </button>
    </form>
  );
}

function Help() {
  return (
    <p className="sevkey" style={{ marginTop: 16 }}>
      Type at least 2 letters of a home&apos;s name or city, or the first 3 to 5 digits of a ZIP code. Spelling counts, so try
      just part of the name, like &quot;pines&quot; instead of &quot;The Pines Care Center.&quot;
    </p>
  );
}

async function Results({ searchParams }: Props) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, MAX_QUERY);
  const { total, results } = searchHomes(q);
  return (
    <>
      <section className="title">
        <div className="wrap">
          <h1>Find a nursing home</h1>
          <p className="sub">Search every Medicare and Medicaid nursing home in the CMS file by name, city or ZIP code.</p>
          <Form q={q} />
          {q.length < 2 ? <Help /> : null}
        </div>
      </section>
      {q.length >= 2 ? (
        <section className="wrap" style={{ paddingBottom: 48 }}>
          {dataSource() === "sample" ? <p className="sample">Sample data: these homes are made up.</p> : null}
          {total === 0 ? (
            <>
              <p className="label" role="status">
                No homes match &quot;{q}&quot;
              </p>
              <Help />
            </>
          ) : (
            <>
              <p className="label" role="status">
                {plural(total, "home")} match &quot;{q}&quot;
                {total > results.length ? ` · showing the first ${formatCount(results.length)}` : ""}
              </p>
              <ol className="homes">
                {results.map((h) => {
                  const s = homeStatus(h, citationsFor(h));
                  return (
                    <li key={h.ccn}>
                      <Link href={`/home/${h.ccn}`}>
                        <span className="nm">{titleCase(h.name)}</span>
                        <span className="wh">
                          {titleCase(h.city)}, {h.state} {h.zip}
                        </span>
                        <span className={`st ${s.kind}`}>{s.text}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
              {total > results.length ? <p className="sevkey">Add more words to narrow it down.</p> : null}
            </>
          )}
        </section>
      ) : null}
    </>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<section className="title"><div className="wrap"><h1>Find a nursing home</h1><Form q="" /></div></section>}>
      <Results {...props} />
    </Suspense>
  );
}
