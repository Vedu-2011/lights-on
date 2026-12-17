import type { Metadata } from "next";
import { Suspense } from "react";
import { buildResponderList, TAG_WORDS } from "@/components/storm/responders";
import { PrintButton } from "@/components/storm/PrintButton";
import { formatStamp } from "@/lib/data/format";
import styles from "./responders.module.css";

export const metadata: Metadata = {
  title: "Call list for responders — Lights On",
  description: "A printable call list of nursing homes cited for emergency power problems, for counties under a winter alert.",
};

type Props = { searchParams: Promise<{ county?: string | string[] }> };

const SAVED = " (saved copy)";

async function ResponderList({ searchParams }: Props) {
  const raw = (await searchParams).county;
  const county = Array.isArray(raw) ? raw[0] : raw;
  const list = await buildResponderList(county);
  const saved = list.source === "snapshot" ? SAVED : "";
  const csvHref = county && /^\d{5}$/.test(county) ? `/for-responders/csv?county=${county}` : "/for-responders/csv";

  return (
    <div className="wrap">
    <div className={styles.page}>
      <h1 className={styles.title}>Call list for responders</h1>
      <p className={styles.sub}>
        {list.scope}. Homes CMS lists as cited for emergency power, generator or heat problems in the last three years.
        {list.asOf ? ` NWS alerts as of ${formatStamp(list.asOf)}${saved}.` : " NWS alerts are not available right now."} CMS data released Dec 2, 2026. A citation is a place to
        start asking, not a prediction.
      </p>
      {list.sample && <p className={styles.note}>Showing made-up sample homes, not real data.</p>}
      {list.unknownCounty && <p className={styles.note}>That county code did not look right, so the full list is shown.</p>}

      <form method="get" className={`${styles.picker} ${styles.noPrint}`}>
        <label htmlFor="county">County</label>
        <select id="county" name="county" defaultValue={county ?? ""}>
          <option value="">All counties under an alert</option>
          {list.alertedCounties.map((c) => (
            <option key={c.fips} value={c.fips}>
              {c.label} ({c.cited} cited)
            </option>
          ))}
        </select>
        <button type="submit" className={styles.btn}>Show list</button>
        <a className={`${styles.btn} ${styles.ghost}`} href={csvHref}>Download CSV</a>
      </form>

      <section className={styles.sheet} aria-label="Call list">
        <p className={styles.printOnly}>
          Lights On · {list.scope}{list.asOf ? ` · NWS alerts as of ${formatStamp(list.asOf)}${saved}` : ""} · CMS data Dec 2, 2026
        </p>
        {list.rows.length === 0 ? (
          <p className={styles.empty}>No cited homes found for this choice.</p>
        ) : (
          <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Call list table, scrolls sideways on small screens">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Home</th>
                  <th scope="col">City</th>
                  <th scope="col">Beds</th>
                  <th scope="col">Residents / day</th>
                  <th scope="col">Cited for</th>
                  <th scope="col">Called / notes</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map(({ home, county: countyName }) => (
                  <tr key={home.ccn}>
                    <td className={styles.name}>
                      {home.name}
                      <div className={styles.note}>{countyName}</div>
                    </td>
                    <td>{home.city}, {home.state}</td>
                    <td>{home.beds ?? "—"}</td>
                    <td>{home.residents === null ? "—" : Math.round(home.residents)}</td>
                    <td>
                      {home.tags.map((t) => (
                        <span key={t} className={styles.tag} title={TAG_WORDS[t]}>
                          {t} {TAG_WORDS[t] ? `· ${TAG_WORDS[t]}` : ""}
                        </span>
                      ))}
                    </td>
                    <td className={styles.fill}>&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className={`${styles.note} ${styles.noPrint}`}>
        Names and numbers come only from the CMS file. Phone numbers are not included: use your own contact list.
        {" "}
        <PrintButton className={`${styles.btn} ${styles.ghost}`} />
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
