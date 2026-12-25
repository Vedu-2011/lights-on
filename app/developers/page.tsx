import Link from "next/link";
import { ANY_POWER_HEAT_WORDS, CITED_WORDS, formatDay, loadMeta } from "@/lib/data";
import styles from "./developers.module.css";
import { pageMeta } from "@/lib/ui/page-meta";

export const metadata = pageMeta({
  title: "Open data API — Lights On",
  description: "Free JSON for responders and builders: counties under a winter alert and the nursing homes there with emergency power or supply citations.",
  path: "/developers",
});

const SITE = "https://lights-on-theta.vercel.app";

type Endpoint = { path: string; title: string; about: string };

const ENDPOINTS: Endpoint[] = [
  {
    path: "/api/v1/tonight",
    title: "Counties under a winter alert right now",
    about:
      "Each county with its alert, its strongest alert type (level), how many nursing homes it has, how many are cited, and about how many people live in them. Most cited counties first. totals.byLevel splits the totals by each county's strongest alert type; a county's homes all count under that one type.",
  },
  {
    path: "/api/v1/county/{fips}",
    title: "Every home in one county, in call order",
    about:
      "Homes in the same rank order the county page uses (group 1 to 4; null = no power or emergency-supply citation), each with the one citation that set its rank, whether it is one of the amber “cited” homes (E0041 or E0015; countsInHeadline), a flag on each tag saying whether it counts in the headline (K0918 generator testing is shown but never counted), its power and emergency-supply tags, and its public business phone when CMS lists one. Includes the county's alert, or null.",
  },
  {
    path: "/api/v1/home/{ccn}",
    title: "One nursing home",
    about:
      "The home, its county and alert, and each power or emergency-supply citation: what CMS wrote, the inspection date, the severity, and what CMS says about fixing it.",
  },
  {
    path: "/api/v1/storm/{id}",
    title: "A past storm",
    about: "The counties a saved storm covered (uri-2021, elliott-2022 or jan-2024-cold), joined to today's CMS file. Same shape as tonight.",
  },
];

const EXAMPLE = `{
  "data": {
    "cms": { "release": "2026-12-02", "from": "2023-12-02", "through": "2026-12-02" },
    "alerts": { "source": "live", "asOf": "2026-12-17T22:03:00.000Z" },
    "sample": false
  },
  "words": {
    "cited": "${CITED_WORDS}",
    "anyPowerHeat": "${ANY_POWER_HEAT_WORDS}"
  },
  "county": { "fips": "99001", "county": "Example County", "state": "ZZ", "stateName": "Example State" },
  "alert": { "headline": "Blizzard Warning", "events": ["Blizzard Warning"], "expires": "2026-12-18T06:00:00.000Z" },
  "totals": { "homes": 2, "cited": 1, "anyPowerHeat": 2, "residents": 120, "residentsReported": 2 },
  "homes": [
    {
      "rank": 1,
      "ccn": "999001",
      "name": "Example Pines Care Center",
      "residents": 81,
      "phone": null,
      "countsInHeadline": true,
      "anyPowerHeat": true,
      "priority": { "group": 1, "reason": "Cited for emergency power, no correction date listed", "inHeadlineCount": true },
      "tags": [{ "tag": "E0041", "label": "Emergency power", "countsInHeadline": true }],
      "links": { "api": "/api/v1/home/999001", "page": "/home/999001" }
    }
  ]
}`;

function cmsDates(): string {
  try {
    const m = loadMeta();
    return `the CMS release of ${formatDay(m.release)}, citations from ${formatDay(m.window.from)} through ${formatDay(m.window.through)}`;
  } catch {
    return "the latest CMS release the site has loaded";
  }
}

export default function Page() {
  return (
    <div className="wrap">
      <article className={styles.page}>
        <h1 className={styles.title}>Open data API</h1>
        <p className={styles.lede}>
          The same lists this site shows, as free JSON. Built for emergency managers, county dashboards and anyone who wants to
          put tonight&rsquo;s alerts next to nursing home power records. No key, no sign-up.
        </p>

        <h2 className={styles.h2}>Try it</h2>
        <pre className={styles.code} tabIndex={0} aria-label="Example command">{`curl ${SITE}/api/v1/tonight`}</pre>
        <p>
          Or open <a href="/api/v1/tonight">/api/v1/tonight</a> in your browser. Every link inside a response is a path on{" "}
          <span className={styles.mono}>{SITE}</span>.
        </p>

        <h2 className={styles.h2}>The four endpoints</h2>
        <ul className={styles.list}>
          {ENDPOINTS.map((e) => (
            <li key={e.path} className={styles.ep}>
              <h3>
                <span className={styles.verb}>GET</span>
                <span className={styles.path}>{e.path}</span>
              </h3>
              <p>
                <b>{e.title}.</b> {e.about}
              </p>
            </li>
          ))}
        </ul>
        <ul className={styles.fields}>
          <li>
            <span className={styles.mono}>fips</span> is the 5-digit county code (King County, Washington is{" "}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- JSON route, not a page: a plain link loads it raw */}
            <a href="/api/v1/county/53033">53033</a>).
          </li>
          <li>
            <span className={styles.mono}>ccn</span> is the home&rsquo;s 6-character CMS Certification Number. Every county list
            links to it.
          </li>
          <li>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- JSON route, not a page: a plain link loads it raw */}
            <span className={styles.mono}>id</span> is <a href="/api/v1/storm/uri-2021">uri-2021</a>,{" "}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- JSON route, not a page: a plain link loads it raw */}
            <a href="/api/v1/storm/elliott-2022">elliott-2022</a> or{" "}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- JSON route, not a page: a plain link loads it raw */}
            <a href="/api/v1/storm/jan-2024-cold">jan-2024-cold</a>.
          </li>
        </ul>

        <h2 className={styles.h2}>Two counts, never mixed up</h2>
        <div className={styles.band}>
          <p>
            <span className={styles.num}>cited</span> counts homes {CITED_WORDS} (tags E0041 or E0015).
          </p>
          <p>
            <span className={styles.num}>anyPowerHeat</span> counts homes with {ANY_POWER_HEAT_WORDS}. It is never smaller than
            cited.
          </p>
        </div>
        <p>
          A missing correction date only means CMS lists no date. It does not mean the problem was never fixed. Each citation
          carries CMS&rsquo;s own status in <span className={styles.mono}>correction.cmsStatus</span> and the plain words this site
          shows in <span className={styles.mono}>correction.words</span>.
        </p>

        <h2 className={styles.h2}>What a county looks like</h2>
        <p className={styles.muted}>Shortened. The home here is made up.</p>
        <pre className={styles.code} tabIndex={0} aria-label="Example county response">{EXAMPLE}</pre>

        <h2 className={styles.h2}>How fresh it is</h2>
        <p>
          Every response starts with <span className={styles.mono}>data</span>: the CMS release and the time the alerts were
          read. Right now the home and citation numbers come from {cmsDates()}. Alerts come from the National Weather Service and
          are read again about every 5 minutes. If the weather service is down, <span className={styles.mono}>alerts.source</span>{" "}
          says <span className={styles.mono}>&quot;snapshot&quot;</span> and <span className={styles.mono}>asOf</span> says when that
          copy was saved.
        </p>

        <h2 className={styles.h2}>Limits</h2>
        <ul className={styles.fields}>
          <li>Read-only and free. Any website may call it from the browser (open CORS).</li>
          <li>
            Tonight, county and home answers are usually a few minutes old and at most about 15;{" "}
            <span className={styles.mono}>data.alerts.asOf</span> says exactly when the alerts were read. Storm answers are kept
            for a day. Please cache on your side too and don&rsquo;t poll faster than once a minute.
          </li>
          <li>No paging: every home in the county comes back at once. The biggest county, Los Angeles (06037), has 369 homes.</li>
          <li>
            Errors come back as JSON: <span className={styles.mono}>{`{ "error": { "code": "not_found", "message": "…" } }`}</span>{" "}
            with status 400 (bad id), 404 (no such county, home or storm) or 500.
          </li>
          <li>Phone numbers are each home&rsquo;s own public business line from CMS. There is no personal information.</li>
          <li>
            This is a student project, version 1. Field names may grow but will not be renamed inside{" "}
            <span className={styles.mono}>/v1</span>.
          </li>
        </ul>

        <h2 className={styles.h2}>Where the data comes from</h2>
        <p>
          CMS nursing home files (Provider Information, Fire Safety and Health Deficiencies) and National Weather Service alerts.
          See <Link href="/method">How this works</Link> for every source and what the data cannot tell you.
        </p>
        <p className={styles.muted}>
          Not affiliated with CMS or the National Weather Service.
        </p>
      </article>
    </div>
  );
}
