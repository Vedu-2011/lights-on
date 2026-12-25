import Link from "next/link";
import { methodNumbers } from "@/components/method/numbers";
import { CONTACT_URL, PROOF_DOWNLOADS, REPO_URL, citationText, datasetDownloads } from "@/components/research/downloads";
import { OPEN_QUESTIONS } from "@/components/research/questions";
import { CheckList, CheckTable, DownloadList, QuestionList, SourceList } from "@/components/research/Sections";
import { EAGLE_I_CREDIT, researchSources } from "@/components/research/sources";
import { LimitsList, PreStatedQuestion } from "@/components/research/Limits";
import { loadValidation } from "@/components/research/validation";
import { uriOutage } from "@/components/storm/view";
import { ANY_POWER_HEAT_WORDS, CITED_WORDS } from "@/lib/data/cited";
import { formatCount, formatDay } from "@/lib/data/format";
import { loadMeta } from "@/lib/data/meta";
import { TIER_WORDS, type Tier } from "@/lib/data";
import m from "@/components/method/method.module.css";
import styles from "@/components/research/research.module.css";
import { pageMeta } from "@/lib/ui/page-meta";

export const metadata = pageMeta({
  title: "For researchers — Lights On",
  description:
    "The question, data sources with dates and DOIs, method, validation numbers with denominators, limits, open questions a study could test, and how to download and cite the data.",
  path: "/research",
});

const TIERS: Tier[] = [1, 2, 3, 4, 5];
const SECTIONS: [string, string][] = [
  ["question", "Question"],
  ["data", "Data"],
  ["method", "Method"],
  ["validation", "Validation"],
  ["limits", "Limits"],
  ["open-questions", "Open questions"],
  ["download", "Download and cite"],
  ["contact", "Contact"],
];

const pct = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : 0);

export default async function Page() {
  const meta = loadMeta();
  const uri = await uriOutage();
  const n = methodNumbers();
  const checks = loadValidation();
  const matches = meta.countyMatches;
  const dataset = datasetDownloads();
  const sources = researchSources();
  return (
    <div className="wrap">
      <div className={styles.layout}>
      <aside className={styles.rail}>
        <nav aria-label="On this page">
          <p className={styles.railHead}>On this page</p>
          <Toc numbered />
        </nav>
        <p className={styles.railNote}>
          Data: CMS release of {formatDay(meta.release)}.{" "}
          <a href={REPO_URL}>Code and data on GitHub</a>.
        </p>
      </aside>
      <article className={`${m.page} ${styles.paper}`}>
        <p className={styles.kicker}>Lights On · research notes</p>
        <h1 className={m.title}>For researchers</h1>
        <p className={styles.byline}>
          Vedhanth, high school student · written December 2026 · CMS data release of {formatDay(meta.release)}
        </p>
        <p className={m.lede}>
          A short, honest write-up of how Lights On works: what it measures, how I checked it, what it cannot show, and what a
          real study could test next. Every number here is counted from files in the{" "}
          <a href={REPO_URL}>public code repository</a> or quoted from a cited source.
        </p>
        <section aria-label="At a glance">
        <dl className={styles.glance}>
          <div>
            <dt>Nursing homes in the CMS file</dt>
            <dd>{formatCount(n.homes)}</dd>
          </div>
          <div>
            <dt>Cited for E0041 or E0015 in 3 years</dt>
            <dd>{formatCount(n.lampCited)}</dd>
          </div>
          <div>
            <dt>Checks, each with its denominator</dt>
            <dd>{formatCount(checks.length)}</dd>
          </div>
          <div>
            <dt>Public data sources used</dt>
            <dd>{formatCount(sources.filter((s) => s.status !== "proposed").length)}</dd>
          </div>
        </dl>
        </section>
        <nav aria-label="On this page" className={styles.tocInline}>
          <Toc />
        </nav>

        <h2 className={m.h2} id="question">1. The question</h2>
        <p className={styles.question}>
          Which US nursing homes under a winter weather alert right now does CMS list as cited for emergency power or
          emergency-plan problems, and what does the public record say about whether each was corrected?
        </p>
        <p>
          It is a description of public records, not a prediction. Data: CMS release of {formatDay(meta.release)},{" "}
          {formatCount(n.homes)} homes, survey window {formatDay(meta.window.from)} to {formatDay(meta.window.through)}.
        </p>

        <h2 className={m.h2} id="data">2. Data</h2>
        <p>Each source, the copy I used, and a link. The CMS dates and row counts are read from the data file itself.</p>
        <SourceList sources={sources} />
        <p className={m.muted}>{EAGLE_I_CREDIT}</p>

        <h2 className={m.h2} id="method">3. Method</h2>
        <h3 className={m.h3}>Matching homes to alerts</h3>
        <ol className={m.steps}>
          <li>
            Each home gets a standard county code from the SSA–FIPS crosswalk, by county name when that fails, and through
            planning-region codes for Connecticut
            {matches
              ? ` (${formatCount(matches.ssa)}, ${formatCount(matches.name)} and ${formatCount(matches.planningRegion)} homes)`
              : ""}
            . {meta.counts.missingCounty ? `${formatCount(meta.counts.missingCounty)} homes have no county.` : "Every home got a county."}
          </li>
          <li>
            Winter alerts are read from the Weather Service by county code (SAME). If an alert has none, its forecast zones are
            turned into counties with the zone–county file.
          </li>
          <li>
            Each home&rsquo;s CMS map point is placed in a forecast zone. A home counts as inside an alert only when its zone is one
            the alert names. Homes that cannot be placed fall back to the county rule.
          </li>
        </ol>
        <h3 className={m.h3}>What &ldquo;cited&rdquo; means</h3>
        <p>
          &ldquo;Cited&rdquo; (the amber number) means a citation for <b>E0041</b> (emergency and standby power) or <b>E0015</b>{" "}
          (the emergency plan for food, water, medical supplies and backup energy; CMS calls it &ldquo;subsistence needs&rdquo;) in the window: {formatCount(n.lampCited)} of {formatCount(n.homes)} homes
          ({pct(n.lampCited, n.homes)}%). The broader count, always named in full, is{" "}
          <b>{ANY_POWER_HEAT_WORDS}</b>: it adds K0918, K0911, K0916 and F0584 (only when the CMS text names heat, which no row in
          the window does),{" "}
          {formatCount(n.anyCited)} homes ({pct(n.anyCited, n.homes)}%). Each home counts once, by its CMS Certification Number.
        </p>
        <h3 className={m.h3}>Ranking (one rule everywhere)</h3>
        <p>The county pages, call list, CSV and API all use the same order. A home goes in the first step it fits:</p>
        <ol className={m.steps}>
          {TIERS.map((t) => (
            <li key={t}>
              {TIER_WORDS[t]} ({formatCount(n.tiers[t])})
            </li>
          ))}
        </ol>
        <p>
          Inside a step: a tag cited in two or more inspection cycles first, then the newest citation, then more residents per
          day. It is a reading order, not a risk score. Full detail: <Link href="/method#order">How this works</Link>.
        </p>
        <h3 className={m.h3}>What each row in the download carries</h3>
        <p>
          Besides the tags and dates, every citation row has CMS&rsquo;s scope and severity letter (A to L) and whether CMS marks
          it a standard inspection or a complaint inspection. Every home row has CMS&rsquo;s ownership type (for-profit, non-profit
          or government), whether the home is part of a chain (with the chain&rsquo;s CMS ID and size) and CMS&rsquo;s urban or
          rural flag. They are copied from CMS unchanged, so a researcher can compare like with like. Each column is described in
          the <Link href="/research/dataset">data dictionary</Link>.
        </p>
        <h3 className={m.h3} id="outages">Power outages on the storm replays (EAGLE-I)</h3>
        <p>
          The two storm replays (<Link href="/storm/uri-2021">Uri, Feb 2021</Link> and{" "}
          <Link href="/storm/elliott-2022">Elliott, Dec 2022</Link>) also show how many customers in each county had no power,
          every 15 minutes, from EAGLE-I (Oak Ridge National Laboratory; Brelsford et al., <i>Scientific Data</i>, 2024). Tonight&rsquo;s
          alerts have no outage layer.
        </p>
        {uri && uri.finding.counties > 0 ? (
          <>
            <p>
              <b>
                In Winter Storm Uri, {formatCount(uri.finding.over10)} of the {formatCount(uri.finding.counties)} Texas counties that
                were under a winter warning and have a home {CITED_WORDS} had 10% or more of their customers without power at the
                worst moment.
              </b>
            </p>
            <p className={styles.small}>
              Careful: &ldquo;10% or more&rdquo; is the biggest customers-out count in any 15-minute row, divided by the customers
              EAGLE-I models for the county.
              {uri.finding.overModeledTotal > 0
                ? ` In ${formatCount(uri.finding.overModeledTotal)} of the ${formatCount(uri.finding.over10)} the count out was bigger than the modeled total itself, so their percent is not reliable.`
                : ""}{" "}
              A county with no outage row may mean nobody was out or a gap in the record
              {uri.finding.noRows === 0 ? `; none of the ${formatCount(uri.finding.counties)} had that problem` : ` (${formatCount(uri.finding.noRows)} of these counties)`}.{" "}
              {uri.coverageWords} The citations are today&rsquo;s laid over a 2021 storm, not what inspectors knew then, and a county
              count does not say any cited home lost power. Exact rule: <code>bigOutageFinding</code> in{" "}
              <a href={`${REPO_URL}/blob/main/lib/alerts/outage-finding.ts`}>lib/alerts/outage-finding.ts</a>.
            </p>
          </>
        ) : null}
        <h3 className={m.h3}>Correction dates</h3>
        <p>
          I say &ldquo;CMS lists it as corrected on&rdquo; only when CMS marks the citation corrected, and &ldquo;no correction
          date listed&rdquo; when the date is blank ({formatCount(n.noDate.citations)} citations at {formatCount(n.noDate.homes)}{" "}
          homes). A blank date is not evidence the problem is still there.
        </p>

        <h2 className={m.h2} id="validation">4. Validation</h2>
        <p>
          Each check names what was compared and how many. A check only covers what it compared: it shows the site copies the
          public record faithfully, not that the record is right.
        </p>
        <CheckTable checks={checks} />
        <CheckList checks={checks} />
        <p className={styles.small}>
          Not checked: heat citations (F0584) on Care Compare, because the window has none that name heat. Citations from the same
          home are not independent, so the home count is the more careful denominator.
        </p>

        <h2 className={m.h2} id="limits">5. What this can&rsquo;t tell you</h2>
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
        <PreStatedQuestion />

        <h2 className={m.h2} id="open-questions">6. Open questions a study could test</h2>
        <p>
          Lights On stops at the public record. These are questions it raises but cannot answer. Each says what data it would
          need; some of it is public, some needs an approved data request.
        </p>
        <QuestionList questions={OPEN_QUESTIONS} />

        <h2 className={m.h2} id="download">7. Download the data and how to cite it</h2>
        {dataset.length > 0 ? (
          <DownloadList items={dataset} />
        ) : (
          <p>A full one-row-per-home download with a data dictionary is being added. Until then, these are ready now:</p>
        )}
        <DownloadList items={PROOF_DOWNLOADS} />
        <p>Please cite the site, and the original sources above (CMS, the Weather Service and IEM):</p>
        <p className={styles.cite}>{citationText(meta.release)}</p>

        <h2 className={m.h2} id="contact">8. Contact</h2>
        <p className={styles.contact}>
          Researchers: I&rsquo;m happy to share the data or help. <a href={CONTACT_URL}>Open a note on the project&rsquo;s GitHub</a>{" "}
          and I will reply there.
        </p>
        <p className={m.muted}>
          — Vedhanth, a high school student. Not affiliated with CMS, the National Weather Service or any university.
        </p>
      </article>
      </div>
    </div>
  );
}

function Toc({ numbered = false }: { numbered?: boolean }) {
  return (
    <ol className={numbered ? styles.railToc : styles.toc}>
      {SECTIONS.map(([id, label], i) => (
        <li key={id}>
          <a href={`#${id}`}>
            {numbered && <span className={styles.railNum}>{String(i + 1).padStart(2, "0")}</span>}
            {label}
          </a>
        </li>
      ))}
    </ol>
  );
}
