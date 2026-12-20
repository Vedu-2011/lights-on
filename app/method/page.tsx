import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertCheck } from "@/components/method/AlertCheck";
import { loadFindings } from "@/components/method/findings";
import { loadProof } from "@/components/method/proof";
import { MIN_STATE_HOMES, methodNumbers } from "@/components/method/numbers";
import { LimitsList } from "@/components/research/Limits";
import { COUNT_ONCE_NOTE, LEVEL_WORDS } from "@/components/ui/AlertTypes";
import { formatCount } from "@/lib/data/format";
import { loadMeta } from "@/lib/data/meta";
import { ALERT_LEVELS, TIER_WORDS, type Tier } from "@/lib/data";
import styles from "@/components/method/method.module.css";

const TIERS: Tier[] = [1, 2, 3, 4, 5];

export const metadata: Metadata = {
  title: "How this works — Lights On",
  description: "Where the alerts and nursing home data come from, what the tags mean, and what this site cannot tell you.",
};

const cms = (id: string) => `https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/${id}`;

const TAGS: [string, string][] = [
  ["E0041", "Put emergency and standby power systems in place."],
  ["E0015", "Plan for the basic needs of staff and patients during an emergency."],
  ["K0918", "Have a generator or another power source that can supply service within 10 seconds."],
  ["K0911", "Meet the rules for installing and maintaining electrical systems."],
  ["K0916", "Have a battery-powered remote alarm panel where operating staff can reach it."],
];

const pct = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : 0);
/** One decimal for the state table, so 1 of 224 reads 0.4%, not 0%. */
const pctTenth = (part: number, whole: number) => (whole ? ((100 * part) / whole).toFixed(1) : "0.0");

export default function Page() {
  const n = methodNumbers();
  const meta = loadMeta();
  const found = loadFindings();
  const proof = loadProof();
  const round = (id: string) => proof?.rounds.find((r) => r.round === id);
  const roundText = (id: string) => {
    const r = round(id);
    return r ? `${r.matched} of ${r.citations} matched.` : "";
  };
  const low = n.states[0];
  const high = n.states.at(-1);
  const zeroStates = n.states.filter((st) => st.cited === 0).length;
  return (
    <div className="wrap">
    <article className={styles.page}>
      <h1 className={styles.title}>How this works</h1>
      <p className={styles.lede}>
        Two public lists, side by side: counties under a winter alert, and nursing homes that CMS lists as cited for emergency
        power or emergency-plan problems. This page says where each one comes from and what it cannot tell you.
      </p>
      <p>
        Researchers: the <Link href="/research">research page</Link> has the method in short, validation numbers with
        denominators, open questions a study could test, and how to download and cite the data.
      </p>

      <h2 className={styles.h2} id="reading-tonight">Reading tonight&rsquo;s numbers on the home page</h2>
      <ul>
        <li>
          <b>Cited</b> means an inspector wrote it up in the last three years. It doesn&rsquo;t mean a home will lose heat
          tonight. It tells you who to call first. <Link href="#cited">More on what &ldquo;cited&rdquo; means</Link>.
        </li>
        <li>
          <b>Warnings, watches and advisories:</b>{" "}
          {ALERT_LEVELS.map((l) => `${LEVEL_WORDS[l].many}: ${LEVEL_WORDS[l].means}.`).join(" ")} {COUNT_ONCE_NOTE} The colored
          squares are the National Weather Service&rsquo;s own map colors for a winter storm warning, a winter storm watch
          and a winter weather advisory (<a href="https://www.weather.gov/help-map">weather.gov/help-map</a>).
        </li>
        <li>
          <b>Inside the alert area</b> means the home&rsquo;s map point is in a forecast zone or shape the alert names (or
          the alert covers the whole county), not just somewhere in the same county. The home page also gives the bigger
          count of every home in an alerted county, under the county list.
        </li>
        <li>
          <b>Data dates:</b> the strip at the top of every page shows when the NWS alerts were read and which CMS release
          the inspections come from.
        </li>
      </ul>

      <h2 className={styles.h2}>Where the data comes from</h2>
      <ul>
        <li>
          <b>Winter alerts:</b> the <a href="https://www.weather.gov/documentation/services-web-alerts">National Weather Service alerts service</a>.{" "}
          <Suspense fallback="Checking the alerts now…">
            <AlertCheck />
          </Suspense>{" "}
          If the service is down the site shows the last saved copy and its time.
        </li>
        <li>
          <b>Nursing homes:</b> CMS Provider Information (<a href={cms("4pq5-n9py")}>4pq5-n9py</a>, {formatCount(n.homes)} homes).
        </li>
        <li>
          <b>Fire safety citations:</b> <a href={cms("ifjz-ge4w")}>ifjz-ge4w</a> (200,112 rows). <b>Health citations:</b>{" "}
          <a href={cms("r5ix-sfxw")}>r5ix-sfxw</a> (418,221 rows).
        </li>
        <li>
          All three are the November 2026 data, released Dec 2, 2026. CMS plans its next update Jan 27, 2027.{" "}
          <a href="https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf">CMS data dictionary</a>.
        </li>
        <li>
          <b>Counties:</b> the <a href="https://doi.org/10.60592/rpkm-8m05">FY2026 SSA–FIPS crosswalk</a> and the{" "}
          <a href="https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt">Census 2020 county file</a>. All {formatCount(n.homes)} homes
          matched a county.
        </li>
        <li>
          <b>Storm replays:</b> the <a href="https://mesonet.agron.iastate.edu/request/gis/watchwarn.phtml">Iowa Environmental Mesonet warning archive</a>{" "}
          and <a href="https://github.com/topojson/us-atlas">US Atlas county shapes</a>.
        </li>
      </ul>

      <h2 className={styles.h2}>The three-year window</h2>
      <p>
        I count citations from surveys dated Dec 2, 2023 through Dec 2, 2026. Older rows (5,308) are left out. A home is counted
        once, even if it has several citations, using its CMS Certification Number.
      </p>

      <h2 className={styles.h2}>The tags, in plain words</h2>
      <ul className={styles.tags}>
        {TAGS.map(([code, words]) => {
          const t = n.tags[code] ?? { citations: 0, homes: 0 };
          return (
            <li key={code}>
              <span className={styles.code}>{code}</span>
              {words}{" "}
              <span className={styles.muted}>
                ({formatCount(t.citations)} citations · {formatCount(t.homes)} homes)
              </span>
            </li>
          );
        })}
      </ul>
      <p>
        I also watch tag F0584, but only when CMS&rsquo;s own text mentions heat, heaters or temperature. In this release none
        of its 9,059 rows did, so it adds nothing today.
      </p>

      <h2 className={styles.h2} id="cited">What &ldquo;cited&rdquo; means on this site</h2>
      <p>
        The amber number everywhere on this site counts only homes cited for <b>E0041</b> (emergency and standby power) or{" "}
        <b>E0015</b> (the emergency plan for food, water, medical supplies and backup energy; CMS calls it &ldquo;subsistence needs&rdquo;):{" "}
        <span className={styles.num}>{formatCount(n.lampCited)}</span> of {formatCount(n.homes)} homes ({pct(n.lampCited, n.homes)}%).
      </p>
      <p>
        The bigger number always has its own name: <b>any power or emergency-supply citation (including generator tests)</b>. That adds the
        three K tags above. {formatCount(n.anyCited)} homes ({pct(n.anyCited, n.homes)}%) have at least one. The most common
        is K0918 (generator start time and test records), in {formatCount(n.tags.K0918?.homes ?? 0)} homes.
      </p>
      {low && high && (
        <>
          <h3 className={styles.h3}>It depends a lot on the state</h3>
          <p>
            How often inspectors write E0041 or E0015 changes a lot from state to state. Among the {n.states.length} states with
            at least {MIN_STATE_HOMES} homes, the share of homes cited runs from {pctTenth(low.cited, low.homes)}% in {low.name} to{" "}
            {pctTenth(high.cited, high.homes)}% in {high.name}
            {zeroStates > 1 ? `, and ${zeroStates} of those states have none at all` : ""}. A low number can mean fewer problems, or
            inspectors there may write these problems under other tags. This site cannot tell which, so compare homes inside one
            state, not states with each other.
          </p>
          <h3 className={styles.h3} id="county-share">Why some counties have such a high share</h3>
          <p>
            Across the whole country, {formatCount(n.lampCited)} of {formatCount(n.homes)} homes are cited ({pct(n.lampCited, n.homes)}%). States differ a lot,
            so compare a county with its own state, not only with the whole country:
          </p>
          <ul>
            {n.counties.map((c) => (
              <li key={c.fips}>
                <b>{c.label}:</b> {formatCount(c.cited)} of {formatCount(c.homes)} homes cited ({pct(c.cited, c.homes)}%).
                {c.state ? ` ${c.state.name} as a whole: ${formatCount(c.state.cited)} of ${formatCount(c.state.homes)} (${pct(c.state.cited, c.state.homes)}%).` : ""}
              </li>
            ))}
          </ul>
          <p>
            A high county share is a reason to look closer, not proof that homes there are worse. It can also come from how often
            that state&rsquo;s inspectors use these two tags.
          </p>
          <details className={styles.query}>
            <summary>Every state&rsquo;s share, A to Z</summary>
            <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.muted}>
                Homes cited for E0041 or E0015 out of all homes in the CMS file, by state. This shows how inspectors in each state
                write these tags, not which state is worse.
              </caption>
              <thead>
                <tr><th scope="col">State</th><th scope="col">Cited</th><th scope="col">Homes</th><th scope="col">Share</th></tr>
              </thead>
              <tbody>
                {n.allStates.map((st) => (
                  <tr key={st.code}>
                    <th scope="row">{st.name}</th>
                    <td>{formatCount(st.cited)}</td>
                    <td>{formatCount(st.homes)}</td>
                    <td>{pctTenth(st.cited, st.homes)}%</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row">Whole country</th>
                  <td>{formatCount(n.lampCited)}</td>
                  <td>{formatCount(n.homes)}</td>
                  <td>{pctTenth(n.lampCited, n.homes)}%</td>
                </tr>
              </tbody>
            </table>
            </div>
          </details>
        </>
      )}
      <h3 className={styles.h3} id="no-date">How many have no correction date listed</h3>
      <p>
        <span className={styles.num}>{formatCount(n.noDate.citations)}</span> power or emergency-supply citations, at {formatCount(n.noDate.homes)} homes,
        have no correction date in the CMS file. Only {formatCount(n.noDate.citedHomes)} of those homes have it on an E0041 or E0015
        citation; the rest are generator or electrical (K) tags. It only means CMS shows no correction date.
      </p>

      <h2 className={styles.h2} id="order">Which homes come first</h2>
      <p>
        The county pages, the call list, the CSV and the API all use the same order. Each home goes in the first step it fits.
        The order is a reading order, not a score.
      </p>
      <ol className={styles.steps}>
        {TIERS.map((t) => (
          <li key={t}>
            {TIER_WORDS[t]} ({formatCount(n.tiers[t])} {n.tiers[t] === 1 ? "home" : "homes"})
          </li>
        ))}
      </ol>
      <p>
        Inside each step, a rule cited in two or more inspection cycles comes first, then the newest citation. After that,
        homes with more residents per day come first. Each row names the one citation that set its place, and the list shows
        each step as a heading. A home can be near the top without being one of the amber &ldquo;cited&rdquo; homes (E0041 or
        E0015), for example when a generator citation has no correction date listed.
      </p>

      <h2 className={styles.h2} id="findings">What I found in the CMS data</h2>
      {found ? (
        <>
          <p>
            These come only from the CMS nursing home files (release {found.release}). A script counts them, and a second,
            separate script counts them again from the raw files. Each one has a &ldquo;Careful&rdquo; note that says what it does not show.
          </p>
          <ol className={styles.findings}>
            {found.findings.map((f) => (
              <li key={f.id} id={`finding-${f.id}`} className={styles.finding}>
                <h3 className={styles.h3}>{f.title}</h3>
                <p className={styles.findingLead}>{f.sentence}</p>
                <p>
                  <b>Careful:</b> {f.caution}
                </p>
                <details className={styles.query}>
                  <summary>The exact count, as a database query</summary>
                  <pre className={styles.mono}>{f.query}</pre>
                </details>
              </li>
            ))}
          </ol>
          <h3 className={styles.h3}>How the words are used here</h3>
          <ul>
            {found.definitions.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className={styles.muted}>The findings file is not loaded right now, so this list is empty. The rest of the site still works.</p>
      )}

      <h2 className={styles.h2} id="limits">What this can&rsquo;t tell you</h2>
      <LimitsList
        homes={n.homes}
        release={meta.release}
        windowFrom={meta.window.from}
        windowThrough={meta.window.through}
        lampCited={n.lampCited}
        anyCited={n.anyCited}
        low={n.states[0]}
        high={n.states.at(-1)}
      />
      <p>
        A question a study could test, written down before it is run, is on the <Link href="/research#prereg-title">For researchers</Link> page.
      </p>

      <h2 className={styles.h2} id="checked">How I checked it</h2>
      <p>
        I wanted to know if the citations on this site match what Medicare shows the public. A script opened each picked
        home&rsquo;s fire safety page on <a href="https://www.medicare.gov/care-compare/">Medicare Care Compare</a>, one page every
        5 seconds, and compared it with the data here: the same citation words, the same survey date, and the same correction date.
      </p>
      {proof ? (
        <div className={styles.band}>
          <p>
            <span className={styles.num}>
              {formatCount(proof.matched)} of {formatCount(proof.checked)}
            </span>{" "}
            power and generator citations matched Care Compare. None were missing and none had a different date. They belong to
            the <span className={styles.num}>{formatCount(proof.homesWithCitations)}</span> picked homes that have any power citation here.
          </p>
          <p>
            It also looked up <span className={styles.num}>{formatCount(proof.zeroConfirmed)}</span> homes that show no power citations on
            this site. Care Compare shows none for them in the same three years either.
          </p>
        </div>
      ) : (
        <p className={styles.muted}>The check results file is not loaded right now.</p>
      )}
      {proof && (
        <>
        <p>The script looked up 130 homes in three rounds (the round column in the CSV says r1, r3 or r4). Some r1 homes have no power citations here and none on Care Compare in the window, so they have no row in the CSV. The 40-home CSV lists all of them.</p>
        <ul>
          <li>r1: 40 homes from a random draw (fixed seed, so it can be repeated). {roundText("r1")}</li>
          <li>r3: 20 homes in counties under a live winter alert. {roundText("r3")}</li>
          <li>r4: 60 more random homes, none picked before, plus the 10 homes with no citations here. {roundText("r4")}</li>
        </ul>
        <p>
          Care Compare also listed {proof.olderOnPage} older citations for these homes. All were from before Dec 2, 2023, so they are left out
          here on purpose. Care Compare shows the citation words, not the tag number, so a match means same words and same dates.
          Heat citations (F0584) were not part of this check, because the data has none in the window.
        </p>
        </>
      )}
      <ul>
        <li>
          <a href="/method/proof/handcheck-all-citations.csv">Every citation compared, all three rounds</a> (CSV, one row per
          citation: CMS number, tag, dates, and what Care Compare showed)
        </li>
        <li><a href="/method/proof/handcheck-40.csv">The first 40 homes, one row each</a> (CSV, with a Care Compare link for each)</li>
      </ul>

      <h3 className={styles.h3}>Check one home yourself by hand</h3>
      <ol className={styles.steps}>
        <li>Open the all-rounds CSV and pick a row that says MATCH. Note its CMS number.</li>
        <li>
          Go to <span className={styles.mono}>medicare.gov/care-compare/inspections/nursing-home/</span>
          <i>CMS number</i><span className={styles.mono}>/fire</span> (the first 40 homes have this link in their CSV).
        </li>
        <li>Find the emergency power or generator citations and their survey dates.</li>
        <li>Search the same CMS number on this site and open the home. The words, survey date and correction date should match.</li>
        <li>Or open the <a href="https://data.cms.gov/provider-data/dataset/ifjz-ge4w">CMS fire safety dataset</a>, filter by the CMS number, and compare.</li>
      </ol>

      <h3 className={styles.h3}>&ldquo;No correction date listed&rdquo; does not mean &ldquo;not fixed&rdquo;</h3>
      <p>
        When CMS shows no correction date, it only means the file has no date. The home may have fixed it and the date was not
        recorded yet, or the fix may still be in progress. Some dates in the file are for a plan or a waiver, not a finished fix,
        so this site only says &ldquo;CMS lists it as corrected on&rdquo; when CMS marks it as corrected. I never call a citation open.
      </p>

      <h2 className={styles.h2} id="built">What I built and what AI tools did</h2>
      <p>The Hackstead rules allow AI tools if you say which ones and what you made. Here it is plainly.</p>
      <ul>
        <li>
          <b>Me:</b> I picked the problem and the one question this site answers. I picked the data (CMS nursing home files and
          Weather Service alerts) and made the rules: what counts as &ldquo;cited&rdquo;, the three-year window, the call order, and
          the words the site may use. I read the check results and decided what to fix.
        </li>
        <li>
          <b>Claude Code (Anthropic)</b> wrote most of the code: the pages, maps, call list, data scripts and tests. A Claude
          planning chat turned my decisions into step-by-step jobs for it.
        </li>
        <li>
          <b>Codex (OpenAI)</b> wrote early parts of the data pipeline and the storm replay code, and reviewed code early on.
        </li>
        <li>AI &ldquo;test judges&rdquo; used the site and listed what was confusing. I chose which fixes to make.</li>
      </ul>
      <p>I didn&rsquo;t type the code myself. The question, the data choices, the rules and the checking are mine.</p>

      <p className={styles.muted}>
        Not affiliated with CMS or the National Weather Service. See <Link href="/">the home page</Link> for tonight&rsquo;s alerts.
      </p>
    </article>
    </div>
  );
}
