import type { Metadata } from "next";
import Link from "next/link";
import { methodNumbers } from "@/components/method/numbers";
import { CONTACT_URL, PROOF_DOWNLOADS, REPO_URL, citationText, datasetDownloads } from "@/components/research/downloads";
import { OPEN_QUESTIONS } from "@/components/research/questions";
import { CheckList, DownloadList, QuestionList, SourceList } from "@/components/research/Sections";
import { EAGLE_I_CREDIT, researchSources } from "@/components/research/sources";
import { loadValidation } from "@/components/research/validation";
import { formatCount, formatDay } from "@/lib/data/format";
import { loadMeta } from "@/lib/data/meta";
import { TIER_WORDS, type Tier } from "@/lib/data";
import m from "@/components/method/method.module.css";
import styles from "@/components/research/research.module.css";

export const metadata: Metadata = {
  title: "For researchers — Lights On",
  description:
    "The question, data sources with dates and DOIs, method, validation numbers with denominators, limits, open questions a study could test, and how to download and cite the data.",
};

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

export default function Page() {
  const meta = loadMeta();
  const n = methodNumbers();
  const v = loadValidation();
  const matches = meta.countyMatches;
  const dataset = datasetDownloads();
  return (
    <div className="wrap">
      <article className={m.page}>
        <h1 className={m.title}>For researchers</h1>
        <p className={m.lede}>
          A short, honest write-up of how Lights On works: what it measures, how I checked it, what it cannot show, and what a
          real study could test next. Every number here is counted from files in the{" "}
          <a href={REPO_URL}>public code repository</a> or quoted from a cited source.
        </p>
        <nav aria-label="On this page">
          <ul className={styles.toc}>
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <h2 className={m.h2} id="question">1. The question</h2>
        <p className={styles.question}>
          Which US nursing homes under a winter weather alert right now does CMS list as cited for emergency power or heat
          problems, and what does the public record say about whether each was corrected?
        </p>
        <p>
          It is a description of public records, not a prediction. Data: CMS release of {formatDay(meta.release)},{" "}
          {formatCount(n.homes)} homes, survey window {formatDay(meta.window.from)} to {formatDay(meta.window.through)}.
        </p>

        <h2 className={m.h2} id="data">2. Data</h2>
        <p>Each source, the copy I used, and a link. The CMS dates and row counts are read from the data file itself.</p>
        <SourceList sources={researchSources()} />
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
          (food, water, heat and the power to run them) in the window: {formatCount(n.lampCited)} of {formatCount(n.homes)} homes
          ({pct(n.lampCited, n.homes)}%). The broader count, always named in full, is{" "}
          <b>any power or heat citation (including generator tests)</b>: it adds K0918, K0911, K0916 and heat-related F0584,{" "}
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
        <CheckList checks={v.checks} />
        {!v.careCompare && <p className={m.muted}>The Care Compare result file is not loaded right now, so those two checks are missing.</p>}
        <p className={styles.small}>
          Not checked: heat citations (F0584) on Care Compare, because the window has none that name heat. Citations from the same
          home are not independent, so the home count is the more careful denominator.
        </p>

        <h2 className={m.h2} id="limits">5. What this can&rsquo;t tell you</h2>
        <div className={m.band}>
          <ul>
            <li>
              <b>Citations have not been shown to predict harm.</b> A 2026 study of 294 nursing homes hit by Hurricane Michael found
              that no emergency preparedness citation predicted death, hospital stays or decline afterward; two building-code
              citations predicted decline (Festa N, et al. &ldquo;Evaluating administrative compliance as a predictor of nursing
              home postdisaster outcomes in the USA.&rdquo; <i>BMJ Public Health</i>, 2026.{" "}
              <a href="https://doi.org/10.1136/bmjph-2025-003148">doi:10.1136/bmjph-2025-003148</a>). So this site ranks records;
              it does not rank danger.
            </li>
            <li>
              <b>States write citations differently.</b> Among states with 50 or more homes, the share cited runs from{" "}
              {n.states[0] ? `${pct(n.states[0].cited, n.states[0].homes)}% in ${n.states[0].name}` : "—"} to{" "}
              {n.states.at(-1) ? `${pct(n.states.at(-1)!.cited, n.states.at(-1)!.homes)}% in ${n.states.at(-1)!.name}` : "—"}. That gap
              may be about inspectors, not homes. Compare homes within a state.
            </li>
            <li><b>One snapshot.</b> One CMS release and a three-year window. Homes may have changed since the last inspection.</li>
            <li>
              <b>Care Compare is not an independent source.</b> It shows the same CMS records. Matching it proves the copy, not
              the inspection.
            </li>
            <li>
              <b>Storm replays are anachronistic.</b> They lay today&rsquo;s citations over past alert areas. They are not what anyone
              knew then and say nothing about what happened to any home.
            </li>
            <li>
              <b>No outcomes, no outages.</b> The site has no data on residents&rsquo; health or on whether a building lost power.
              County outage counts (like EAGLE-I) cannot say whether one building lost power.
            </li>
          </ul>
        </div>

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
  );
}
