import { Suspense } from "react";
import { buildResponderList, groupRows, isKnownCounty, type ResponderRow, type TagLine } from "@/components/storm/responders";
import { FocusFromHash } from "@/components/storm/FocusFromHash";
import { PrintOnLoad } from "@/components/storm/PrintOnLoad";
import { PrintButton } from "@/components/storm/PrintButton";
import { ANY_POWER_HEAT_WORDS, CITED_WORDS, formatCount, formatStamp, plural } from "@/lib/data";
import { PageStamp } from "@/components/live/LiveAlerts";
import styles from "./responders.module.css";
import { pageMeta } from "@/lib/ui/page-meta";
import { ShareAddress } from "@/components/ui/ShareAddress";

export const metadata = pageMeta({
  title: "Call list for responders — Lights On",
  description: "A printable call list, in the order to call first, of nursing homes with emergency power or emergency-supply citations in counties under a winter alert.",
  path: "/for-responders",
  manyViews: true,
});

type Props = { searchParams: Promise<{ county?: string | string[]; show?: string | string[]; print?: string | string[] }> };

/** Rows sent to the page before "Show all" (the full list is ?show=all; the CSV always has every row). */
const FIRST_ROWS = 25;
const LIST_ID = "call-list";
const rowId = (n: number) => `row-${n}`;

const sameLine = (a: TagLine, b: TagLine | null) => b !== null && a.tag === b.tag && a.date === b.date && a.fix === b.fix;
/** Newest citation per rule, minus the one already shown as "Set the order" (a newer one of the same rule stays). */
const otherLines = (r: ResponderRow) => r.tags.filter((t) => !sameLine(t, r.setBy));

const SAVED = " (saved copy)";

async function ResponderList({ searchParams }: Props) {
  const params = await searchParams;
  const raw = params.county;
  const county = Array.isArray(raw) ? raw[0] : raw;
  const showAll = [params.show].flat().includes("all");
  const printNow = [params.print].flat().includes("1");
  const list = await buildResponderList(county);
  const saved = list.source === "snapshot" ? SAVED : "";
  const countyQuery = county && isKnownCounty(county) ? `county=${county}` : "";
  const csvHref = countyQuery ? `/for-responders/csv?${countyQuery}` : "/for-responders/csv";
  const limited = !showAll && list.rows.length > FIRST_ROWS;
  const hidden = list.rows.length - FIRST_ROWS;
  const allBase = `/for-responders?${countyQuery ? `${countyQuery}&` : ""}show=all`;
  const allHref = `${allBase}#${rowId(FIRST_ROWS + 1)}`;
  // Only the first rows travel to the browser until someone asks for all of them (the full list was 2.4 MB of HTML).
  const groups = groupRows(list.rows)
    .map((g) => ({ ...g, total: g.rows.length, rows: limited ? g.rows.filter((x) => x.n <= FIRST_ROWS) : g.rows }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="wrap">
    <ShareAddress path={countyQuery ? `/for-responders?${countyQuery}` : "/for-responders"} />
    <div className={styles.page}>
      <PageStamp source={list.source} asOf={list.asOf} counties={list.alertedCounties.length} />
      <h1 className={styles.title}>Call list for responders</h1>
      <p className={styles.sub}>
        {list.scope}. {plural(list.counts.any, "home")} with {ANY_POWER_HEAT_WORDS} in the last three years.{" "}
        <b className={styles.lampText}>{formatCount(list.counts.cited)}</b> of them were {CITED_WORDS} (E0041 or E0015),
        shown in amber. Call from the top.
      </p>
      <p className={styles.fine}>
        Each row names the one citation that set its place.
        {list.asOf ? ` NWS alerts as of ${formatStamp(list.asOf)}${saved}.` : " NWS alerts are not available right now."} CMS data
        released Dec 2, 2026. A citation is a place to start asking, not a prediction.
      </p>
      {list.sample && <p className={styles.note}>Showing made-up sample homes, not real data.</p>}
      {list.unknownCounty && <p className={styles.note}>That county code did not look right, so the full list is shown.</p>}

      <form method="get" className={`${styles.picker} ${styles.noPrint}`}>
        <label htmlFor="county">County</label>
        <select id="county" name="county" defaultValue={county ?? ""}>
          <option value="">All counties under an alert</option>
          {list.alertedCounties.map((c) => (
            <option key={c.fips} value={c.fips}>
              {c.label} ({c.cited} cited · {c.any} with any power or emergency-supply citation)
            </option>
          ))}
        </select>
        <button type="submit" className={styles.btn}>Show list</button>
        <span className={styles.actions}>
          <a className={`${styles.btn} ${styles.ghost}`} href={csvHref}>Download CSV</a>
          <a className={`${styles.btn} ${styles.ghost}`} href={countyQuery ? `/for-responders/brief?${countyQuery}` : "/for-responders/brief"}>
            One-page brief
          </a>
        </span>
      </form>
      <p className={`${styles.fine} ${styles.noPrint}`}>
        Reading a home on Medicare Care Compare? <a href="/extension">Get the Lights On Chrome extension</a>.
      </p>

      <section id={LIST_ID} className={styles.sheet} aria-label="Call list" data-limited={limited ? "true" : "false"}>
        <p className={styles.printOnly}>
          Lights On · {list.scope}{list.asOf ? ` · NWS alerts as of ${formatStamp(list.asOf)}${saved}` : ""} · CMS data Dec 2, 2026
        </p>
        {list.rows.length === 0 ? (
          <p className={styles.empty}>{list.asOf ? "No homes with a power or emergency-supply citation for this choice." : "Alerts are not available right now, so this list is empty. Pick a county above to see its homes."}</p>
        ) : (
          <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Call list table, scrolls sideways on small screens">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Home</th>
                  <th scope="col">Size</th>
                  <th scope="col">Why this order · citations</th>
                  <th scope="col">Alert</th>
                  <th scope="col">Called / notes</th>
                </tr>
              </thead>
              {groups.map((g) => (
              <tbody key={g.heading} className={styles.group}>
                <tr className={styles.groupRow}>
                  <th scope="rowgroup" colSpan={6}>
                    {g.heading} <span className={styles.groupCount}>· {plural(g.total, "home")}</span>
                  </th>
                </tr>
                {g.rows.map(({ row: r, n }) => (
                  <tr key={r.ccn} id={rowId(n)} tabIndex={-1}>
                    <td className={styles.order}>{n}</td>
                    <td>
                      <div className={styles.name}>{r.name}</div>
                      {r.phone && r.tel ? (
                        <div><a href={r.tel} className={styles.phone}>{r.phone}</a></div>
                      ) : null}
                      <div className={styles.note}>
                        {r.address}, {r.city}, {r.state} {r.zip}
                        <br />
                        {r.county}
                        <br />
                        CMS number{" "}
                        <a href={r.careCompare} className={styles.ccn}>
                          {r.ccn}<span className={styles.srOnly}> on Medicare Care Compare</span>
                        </a>
                      </div>
                    </td>
                    <td className={styles.size}>
                      {r.residents === null ? "—" : formatCount(r.residents)} <span className={styles.note}>residents/day</span>
                      <br />
                      {r.beds === null ? "—" : formatCount(r.beds)} <span className={styles.note}>beds</span>
                    </td>
                    <td>
                      <span className={r.cited ? styles.chipIn : styles.chipOut}>{r.chip}</span>
                      <div className={r.cited ? styles.reasonCited : styles.reason}>{r.reason}</div>
                      {r.setBy && (
                        <p className={styles.setBy}>
                          <span className={styles.note}>Set the order:</span>{" "}
                          <span className={r.setBy.cited ? styles.tag : styles.tagPlain}>{r.setBy.label}</span>{" "}
                          <span className={styles.note}>{r.setBy.date} · {r.setBy.fix}</span>
                        </p>
                      )}
                      {otherLines(r).length > 0 && (
                        <>
                          <span className={styles.note}>{r.setBy ? "Newest citation for each rule:" : "Citations:"}</span>
                          <ul className={styles.tags}>
                            {otherLines(r).map((t) => (
                              <li key={t.tag}>
                                <span className={t.cited ? styles.tag : styles.tagPlain}>{t.label}</span>{" "}
                                <span className={styles.note}>{t.date} · {t.fix}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </td>
                    <td className={styles.alert}>
                      {r.alert ? (
                        <>
                          {r.alert.words}
                          <div className={styles.note}>ends {r.alert.ends}</div>
                        </>
                      ) : (
                        <span className={styles.note}>No alert now</span>
                      )}
                    </td>
                    <td className={styles.fill} aria-hidden="true">&nbsp;</td>
                  </tr>
                ))}
              </tbody>
              ))}
            </table>
          </div>
        )}
        {limited && (
          <p className={`${styles.moreBar} ${styles.noPrint}`}>
            <span className={styles.note}>
              Showing the first {formatCount(FIRST_ROWS)} of {formatCount(list.rows.length)}. The Print button and the CSV have every home.
            </span>{" "}
            <a href={allHref} className={styles.btn}>
              Show all {formatCount(list.rows.length)} homes
            </a>
          </p>
        )}
        {limited && (
          <p className={styles.printOnly}>
            This printout has the first {formatCount(FIRST_ROWS)} of {formatCount(list.rows.length)} homes. Use the page&rsquo;s Print button for every home.
          </p>
        )}
      </section>
      <p className={`${styles.note} ${styles.noPrint}`}>
        {list.rows.some((r) => r.phone)
          ? "Names, addresses and phone numbers come only from the CMS file (each home’s own public business line). Phone numbers can be out of date, so keep your own contact list too."
          : "Names and addresses come only from the CMS file. Phone numbers are not in this copy of the data yet: use your own contact list."}{" "}
        In an emergency, call 911.
        {" "}
        <PrintButton className={`${styles.btn} ${styles.ghost}`} fullHref={limited ? `${allBase}&print=1` : undefined} />
        {printNow && !limited && <PrintOnLoad />}
        {showAll && <FocusFromHash />}
      </p>
    </div>
    </div>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<p>Loading the call list…</p>}>
      <ResponderList {...props} />
    </Suspense>
  );
}
