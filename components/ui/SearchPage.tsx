import Link from "next/link";
import { citationsFor, dataSource, formatCount, homeName, plural, searchHint, searchHomes, titleCase, type SearchHint } from "@/lib/data";
import { homeStatus } from "@/lib/ui/status";

import { MAX_QUERY } from "@/lib/data/known";

export { MAX_QUERY };

export function SearchForm({ q }: { q: string }) {
  return (
    <form action="/find" method="get" role="search" className="field" style={{ marginTop: 24 }}>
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

/** "Did you mean Seattle?" or "Try ZIPs that start with 945" when nothing matched. */
function Hint({ hint }: { hint: SearchHint }) {
  if (!hint) return null;
  if (hint.kind === "city") {
    const city = titleCase(hint.city);
    return (
      <p className="sub">
        Did you mean <Link href={`/search/${encodeURIComponent(city)}`}>{city}</Link>?
      </p>
    );
  }
  return (
    <p className="sub">
      No nursing home in the CMS file has that ZIP code.{" "}
      <Link href={`/search/${hint.prefix}`}>
        See the {plural(hint.count, "home")} in ZIP codes that start with {hint.prefix}
      </Link>
      .
    </p>
  );
}

/** The whole search page. Plain server HTML: the form is a GET form, so it works with JavaScript turned off. */
export function SearchPage({ q }: { q: string }) {
  const { total, results } = searchHomes(q);
  return (
    <>
      <section className="title">
        <div className="wrap">
          <h1>Find a nursing home</h1>
          <p className="sub">Search every Medicare and Medicaid nursing home in the CMS file by name, city or ZIP code.</p>
          <SearchForm q={q} />
          {q.length < 2 ? <Help /> : null}
        </div>
      </section>
      {q.length >= 2 ? (
        <section className="wrap" style={{ paddingBottom: 48 }}>
          {dataSource() === "sample" ? <p className="sample">Sample data: these homes are made up.</p> : null}
          {total === 0 ? (
            <>
              <p className="label" role="status">
                No homes match <span className="q-echo">&quot;{q}&quot;</span>
              </p>
              <Hint hint={searchHint(q)} />
              <Help />
            </>
          ) : (
            <>
              <p className="label" role="status">
                {plural(total, "home")} match <span className="q-echo">&quot;{q}&quot;</span>
                {total > results.length ? ` · showing the first ${formatCount(results.length)}` : ""}
              </p>
              <ol className="homes plain">
                {results.map((h) => {
                  const s = homeStatus(h, citationsFor(h));
                  return (
                    <li key={h.ccn}>
                      <Link href={`/home/${h.ccn}`}>
                        <span className="nm">{homeName(h.name)}</span>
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
