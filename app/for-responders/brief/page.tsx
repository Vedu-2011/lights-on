import { connection } from "next/server";
import { Suspense } from "react";
import { BRIEF_TOP, briefCounty, buildBrief } from "@/components/storm/brief";
import { buildResponderList } from "@/components/storm/responders";
import { PrintButton } from "@/components/storm/PrintButton";
import { ANY_POWER_HEAT_WORDS, CITED_WORDS, formatCount, formatStamp, plural } from "@/lib/data";
import { UNAVAILABLE_TEXT } from "@/lib/forecast";
import { PageStamp } from "@/components/live/LiveAlerts";
import styles from "./brief.module.css";
import { pageMeta } from "@/lib/ui/page-meta";
import { ShareAddress } from "@/components/ui/ShareAddress";

export const metadata = pageMeta({
  title: "County storm brief — Lights On",
  description: "A one-page printed brief for an emergency manager: tonight's alert and low, and the first 10 nursing homes to call.",
  path: "/for-responders/brief",
  manyViews: true,
});

type Props = { searchParams: Promise<{ county?: string | string[] }> };

const CMS_DATE = "Dec 2, 2026";

/** No county (or a county code I don't know): pick one of the counties under an alert. */
async function Picker({ badCode }: { badCode: boolean }) {
  const list = await buildResponderList(undefined);
  return (
    <div className="wrap">
      <div className={styles.page}>
        <PageStamp source={list.source} asOf={list.asOf} counties={list.alertedCounties.length} />
        <h1 className={styles.title}>County storm brief</h1>
        <p className={styles.sub}>
          One printed page for an emergency manager: tonight&rsquo;s alert and low, and the first {BRIEF_TOP} nursing homes to call.
        </p>
        {badCode && <p className={styles.note}>That county code did not look right. Pick a county below.</p>}
        <form method="get" action="/for-responders/brief" className={styles.picker}>
          <label htmlFor="county">County</label>
          <select id="county" name="county" defaultValue="" required>
            <option value="" disabled>Pick a county under a winter alert</option>
            {list.alertedCounties.map((c) => (
              <option key={c.fips} value={c.fips}>
                {c.label} ({c.cited} cited · {c.any} with any power or emergency-supply citation)
              </option>
            ))}
          </select>
          <button type="submit" className={styles.btn}>Make the brief</button>
        </form>
        {list.alertedCounties.length === 0 && (
          <p className={styles.note}>No county is under a winter alert right now (or NWS alerts are not available).</p>
        )}
        <p className={styles.note}>
          <a href="/for-responders">See the full call list</a>
        </p>
      </div>
    </div>
  );
}

async function BriefPage({ fips }: { fips: string }) {
  // Tonight's forecast reads the clock, so this page is built fresh for every visit.
  await connection();
  const { list, top, alert, forecast } = await buildBrief(fips);
  const saved = list.source === "snapshot" ? " (saved copy)" : "";
  const more = list.rows.length - top.length;

  return (
    <div className="wrap">
      <ShareAddress path={`/for-responders/brief?county=${fips}`} />
      <article className={styles.page} aria-labelledby="brief-title">
        <PageStamp source={list.source} asOf={list.asOf} counties={list.alertedCounties.length} />
        <p className={styles.kicker}>Lights On · County storm brief</p>
        <h1 id="brief-title" className={styles.title}>{list.scope}</h1>
        {list.sample && <p className={styles.note}>Showing made-up sample homes, not real data.</p>}

        <div className={styles.facts}>
          <div className={styles.fact}>
            <span className={styles.label}>Winter alert</span>
            {alert ? (
              <p>
                <b>{alert.words}</b>
                <br />
                <span className={styles.note}>ends {alert.ends}</span>
              </p>
            ) : (
              <p>No winter alert listed for this county right now.</p>
            )}
          </div>
          <div className={styles.fact}>
            <span className={styles.label}>Tonight</span>
            {forecast ? (
              <p>
                <b>{forecast.main}</b>
                <br />
                <span className={styles.note}>{forecast.source}</span>
              </p>
            ) : (
              <p>{UNAVAILABLE_TEXT}</p>
            )}
          </div>
          <div className={styles.fact}>
            <span className={styles.label}>Homes</span>
            <p>
              <b>{plural(list.counts.any, "home")}</b> with {ANY_POWER_HEAT_WORDS} in the last three years.{" "}
              <b className={styles.lamp}>{formatCount(list.counts.cited)}</b> {list.counts.cited === 1 ? "was" : "were"} {CITED_WORDS}.
            </p>
          </div>
        </div>

        <h2 className={styles.h2}>
          {top.length === 0 ? "Who to call first" : `Call first: ${top.length === BRIEF_TOP ? "top" : "all"} ${top.length}`}
        </h2>
        {top.length === 0 ? (
          <p>No homes in this county have a power or emergency-supply citation in the last three years.</p>
        ) : (
          <ol className={styles.list}>
            {top.map((r, i) => (
              <li key={r.ccn} className={styles.row}>
                <span className={styles.num} aria-hidden="true">{i + 1}</span>
                <div className={styles.who}>
                  <b className={styles.name}>{r.name}</b>
                  {r.phone && r.tel ? (
                    <a href={r.tel} className={styles.phone}>{r.phone}</a>
                  ) : (
                    <span className={styles.note}>No phone in the CMS file</span>
                  )}
                  <span className={styles.note}>
                    {r.city} · {r.residents === null ? "residents not listed" : `${formatCount(r.residents)} residents/day`} · CMS {r.ccn}
                  </span>
                </div>
                <div className={styles.why}>
                  <span className={r.cited ? styles.reasonCited : styles.reason}>{r.reason}</span>
                  {r.setBy && (
                    <span className={styles.note}>
                      {r.setBy.label} · {r.setBy.date} · {r.setBy.fix}
                    </span>
                  )}
                  <span className={r.cited ? styles.chipIn : styles.chipOut}>{r.chip}</span>
                </div>
              </li>
            ))}
          </ol>
        )}
        {more > 0 && (
          <p className={styles.note}>
            {plural(more, "more home")} on the full call list (the For responders page) and in its CSV.
          </p>
        )}

        <div className={styles.bottom}>
          <section aria-labelledby="read-it">
            <h2 id="read-it" className={styles.h3}>How to read it</h2>
            <ul className={styles.howto}>
              <li>Order: homes with a citation that has no correction date listed come first, then the rest.</li>
              <li>&ldquo;Cited&rdquo; means inspectors cited the home for emergency power (E0041) or an emergency supplies plan (E0015).</li>
              <li>&ldquo;No correction date listed&rdquo; means CMS shows no date. It does not prove the problem is still there.</li>
              <li>A citation is a reason to call and ask, not a prediction. Phone numbers are each home&rsquo;s public line from CMS and can be out of date.</li>
            </ul>
          </section>
          <section aria-labelledby="dates">
            <h2 id="dates" className={styles.h3}>Data dates</h2>
            <ul className={styles.howto}>
              <li>CMS inspections: released {CMS_DATE}.</li>
              <li>{list.asOf ? `NWS alerts: as of ${formatStamp(list.asOf)}${saved}.` : "NWS alerts: not available right now."}</li>
              <li>{forecast ? `${forecast.source}.` : "NWS forecast: not available right now."}</li>
              <li>Printed from Lights On, made with public data only.</li>
            </ul>
          </section>
        </div>
        <p className={styles.emergency}>If anyone is in danger right now, call 911. This sheet is for planning calls.</p>

        <p className={`${styles.actions} ${styles.noPrint}`}>
          <PrintButton className={styles.btn} />
          <a className={`${styles.btn} ${styles.ghost}`} href={`/for-responders?county=${fips}`}>Full call list</a>
          <a className={`${styles.btn} ${styles.ghost}`} href={`/for-responders/csv?county=${fips}`}>Download CSV</a>
        </p>
      </article>
    </div>
  );
}

async function Brief({ searchParams }: Props) {
  const params = await searchParams;
  const fips = briefCounty(params.county);
  if (!fips) return <Picker badCode={Boolean(params.county)} />;
  return <BriefPage fips={fips} />;
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="wrap">Making the brief…</p>}>
      <Brief {...props} />
    </Suspense>
  );
}
