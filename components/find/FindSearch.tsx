"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CITED_WORDS } from "@/lib/data/cited";
import { formatCount, formatDay, plural } from "@/lib/data/format";
import { tagLabel } from "@/lib/data/tags";
import { clampQuery, findHomes, MAX_QUERY, MIN_QUERY, PAGE_SIZE, prepareRows, type FindRow, type FindRowWire } from "./search";
import styles from "./find.module.css";

type Load = { state: "loading" } | { state: "error" } | { state: "ready"; rows: FindRow[] };

const noSubscribe = () => () => {};

function Newest({ row }: { row: FindRow }) {
  if (!row.newestTag || !row.newestDate) return <>No power or heat citations in the last 3 years</>;
  return (
    <>
      Newest power or heat citation: {row.newestTag} ({tagLabel(row.newestTag)}), {formatDay(row.newestDate)}
    </>
  );
}

/** Live search over the whole CMS home list. The list loads once, then every keystroke filters it in the browser. */
export function FindSearch() {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);
  // False in the server HTML, true in the browser: without JavaScript no "Loading…" line gets stuck on the page.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const list = useRef<HTMLOListElement>(null);
  const focusFrom = useRef<number | null>(null);

  useEffect(() => {
    const ctl = new AbortController();
    fetch("/find/index", { signal: ctl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<FindRowWire[]>) : Promise.reject(new Error(String(r.status)))))
      .then((wire) => setLoad({ state: "ready", rows: prepareRows(wire) }))
      .catch((e: unknown) => {
        if (!ctl.signal.aborted) setLoad({ state: "error" });
        void e;
      });
    return () => ctl.abort();
  }, []);

  const result = useMemo(() => (load.state === "ready" ? findHomes(load.rows, query, shown) : null), [load, query, shown]);
  const typed = query.trim().length >= MIN_QUERY;
  const shownCount = result?.rows.length ?? 0;

  // After "Show more", keep the keyboard where the reader was: on the first new result.
  useEffect(() => {
    const from = focusFrom.current;
    if (from === null || shownCount <= from) return;
    focusFrom.current = null;
    list.current?.querySelectorAll<HTMLAnchorElement>("li > a")[from]?.focus();
  }, [shownCount]);

  return (
    <>
      {/* No JavaScript: the form goes to /find?q=…, which sends the reader to the plain /search/<q> page. */}
      <form action="/find" method="get" role="search" className={`field ${styles.form}`} onSubmit={(e) => {
          e.preventDefault();
          // Enter jumps the keyboard to the first result (the live list is already on screen).
          list.current?.querySelector<HTMLAnchorElement>("li > a")?.focus();
        }}>
        <label htmlFor="find-q" className="sr-only">
          Home name, city or ZIP code
        </label>
        <input
          id="find-q"
          name="q"
          type="search"
          inputMode="search"
          value={query}
          onChange={(e) => {
            setQuery(clampQuery(e.target.value));
            setShown(PAGE_SIZE);
          }}
          placeholder="Home name, city or ZIP"
          maxLength={MAX_QUERY}
          autoComplete="off"
          enterKeyHint="search"
          aria-describedby="find-status"
        />
        <button className="btn" type="submit">
          Search
        </button>
      </form>

      <noscript>
        <p className={styles.status}>Type a name, city or ZIP and press Search to see plain results.</p>
      </noscript>

      <p id="find-status" className={styles.status} role="status" aria-live="polite">
        {mounted && load.state === "loading" ? "Loading the list of homes…" : null}
        {load.state === "error" ? "The list of homes did not load. Reload the page to try again, or use the plain search." : null}
        {load.state === "ready" && !typed ? "Type at least 2 letters of a home's name or city, or the first 3 to 5 digits of a ZIP code." : null}
        {result && typed && result.total === 0 ? `No homes match "${query.trim()}". Try just part of the name, or a different spelling.` : null}
        {result && typed && result.total > 0
          ? `${plural(result.total, "home")} match${result.total === 1 ? "es" : ""}${result.total > result.rows.length ? ` · showing ${formatCount(result.rows.length)}` : ""}`
          : null}
      </p>

      {load.state === "error" ? (
        <p>
          <Link href="/search">Open the plain search</Link>
        </p>
      ) : null}

      {result && result.rows.length > 0 ? (
        <>
          <ol className="homes plain" role="list" ref={list} aria-label="Matching nursing homes">
            {result.rows.map((r) => (
              <li key={r.ccn}>
                <Link href={`/home/${r.ccn}`}>
                  <span className="nm">{r.name}</span>
                  <span className="sr-only">. </span>
                  <span className="wh">
                    {r.city}, {r.state} {r.zip}
                  </span>
                  <span className="sr-only">. </span>
                  {r.cited ? (
                    <>
                      <span className={`st a ${styles.flag}`}>{CITED_WORDS[0].toUpperCase() + CITED_WORDS.slice(1)}</span>
                      <span className="sr-only">. </span>
                    </>
                  ) : null}
                  <span className={`${styles.newest} ${r.cited ? "" : styles.quiet}`}>
                    <Newest row={r} />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          {result.total > result.rows.length ? (
            <p className={styles.more}>
              <button type="button" className="btn ghost" onClick={() => {
                  focusFrom.current = result.rows.length;
                  setShown((n) => n + PAGE_SIZE);
                }}>
                Show {Math.min(PAGE_SIZE, result.total - result.rows.length)} more
              </button>
            </p>
          ) : null}
        </>
      ) : null}
    </>
  );
}
