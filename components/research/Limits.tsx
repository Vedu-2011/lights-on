import { formatCount, formatDay } from "@/lib/data/format";
import { ANY_POWER_HEAT_WORDS } from "@/lib/data/cited";
import { WITHIN_STATE, WITHIN_STATE_SENTENCE } from "./within-state";
import m from "@/components/method/method.module.css";
import styles from "./research.module.css";

/**
 * "What this can't tell you" — one list for /method and /research (JUDGES-PROF fix #8).
 * Text: docs/METHOD-LIMITS.md (hs5), with its "pending" items filled from hs6 VALIDATION-3 (Dec 18, 2026).
 * Numbers that do not come from props were re-counted by hs2 from the raw CMS CSVs (release 2026-12-02) on Dec 18:
 * surveys per home from the provider file's two standard-survey dates; first E0041/E0015 row = survey of 2018-01-04.
 * Rule dates: Federal Register 81 FR 63860 (effective Nov 15, 2016; "must be implemented by November 15, 2017") and
 * CMS memo S&C 17-29-ALL (posted 2017-06-02, advance copy of SOM Appendix Z). Both pages opened by hs2 on Dec 18.
 */
export const SURVEYS = {
  one: { homes: 2574, cited: 146 },
  twoOrMore: { homes: 11821, cited: 1491 },
  none: { homes: 286, cited: 0 },
} as const;

/** Fire-safety survey days per home in the window (hs6 VALIDATION-3 part 2b; a day with no citation leaves no row, so lower bounds). */
export const FIRE_DAYS = {
  one: { homes: 3962, cited: 229 },
  two: { homes: 5932, cited: 730 },
  threePlus: { homes: 3227, cited: 678 },
} as const;

export const FIRST_E_TAG_SURVEY = "2018-01-04";
/** E0041 + E0015 rows in the CMS fire-safety file by survey year (hs2 recount, Dec 18; same as hs6 VALIDATION-3). */
export const E_ROWS_BY_YEAR = { 2018: 21, 2024: 938 } as const;

const FESTA_DOI = "10.1136/bmjph-2025-003148";
const RULE_URL =
  "https://www.federalregister.gov/documents/2016/09/16/2016-21404/medicare-and-medicaid-programs-emergency-preparedness-requirements-for-medicare-and-medicaid";
const MEMO_URL =
  "https://www.cms.gov/medicare/provider-enrollment-and-certification/surveycertificationgeninfo/policy-and-memos-to-states-and-regions-items/survey-and-cert-letter-17-29";

export type StateEnd = { name: string; cited: number; homes: number };

export type LimitsProps = {
  homes: number;
  release: string;
  windowFrom: string;
  windowThrough: string;
  lampCited: number;
  anyCited: number;
  /** Lowest and highest share among states with 50+ homes. */
  low?: StateEnd;
  high?: StateEnd;
};

const pct = (part: number, whole: number) => (whole ? Math.round((1000 * part) / whole) / 10 : 0);
/** Same as pct but always one decimal ("21.0"), for figures quoted from a source that writes them that way. */
const pct1 = (part: number, whole: number) => pct(part, whole).toFixed(1);
const share = (s: StateEnd) => `${pct(s.cited, s.homes)}% in ${s.name} (${formatCount(s.cited)} of ${formatCount(s.homes)})`;

export function LimitsList(p: LimitsProps) {
  const { one, twoOrMore, none } = SURVEYS;
  return (
    <div className={m.band}>
      <ol className={styles.limits}>
        <li>
          <b>A citation is not a prediction.</b> It says an inspector wrote something up. A 2026 study of 294 nursing homes hit by
          Hurricane Michael found no emergency-preparedness citation predicted worse outcomes for residents after the storm (Festa
          N, et al., <i>BMJ Public Health</i>, 2026, <a href={`https://doi.org/${FESTA_DOI}`}>doi:{FESTA_DOI}</a>). So this site
          ranks records, not danger.
        </li>
        <li>
          <b>&ldquo;No correction date listed&rdquo; is not &ldquo;not fixed.&rdquo;</b> It only means CMS shows no date.
        </li>
        <li>
          <b>Homes that closed are not here.</b> CMS&rsquo;s list has only homes open now ({formatCount(p.homes)} homes, release of{" "}
          {formatDay(p.release)}), and every citation row belongs to one of them. A home that closed or changed its CMS number
          dropped out with its citations. These files can&rsquo;t say how many that is, so the cited counts are a floor.
        </li>
        <li>
          <b>Some homes were inspected more often.</b> In the three years ({formatDay(p.windowFrom)} to {formatDay(p.windowThrough)}),{" "}
          {formatCount(twoOrMore.homes)} homes had two standard inspections, {formatCount(one.homes)} had one and{" "}
          {formatCount(none.homes)} had none. Homes inspected twice were cited about twice as often ({pct(twoOrMore.cited, twoOrMore.homes)}% vs{" "}
          {pct(one.cited, one.homes)}%). Fire-safety inspection days, where these tags are written, work the same way:{" "}
          {pct1(FIRE_DAYS.one.cited, FIRE_DAYS.one.homes)}% cited with 1 day, {pct1(FIRE_DAYS.two.cited, FIRE_DAYS.two.homes)}% with 2 and{" "}
          {pct1(FIRE_DAYS.threePlus.cited, FIRE_DAYS.threePlus.homes)}% with 3 or more. Counts here do not adjust for that. (CMS lists
          only the two latest standard inspections, so &ldquo;two&rdquo; means two or more.)
        </li>
        <li>
          <b>E tags and K tags are different rules.</b> E0041 and E0015 come from the federal emergency-preparedness rule (42 CFR
          483.73). K0911, K0916 and K0918 come from the Life Safety Code, the fire and building code. The emergency rule sends
          generator testing to the Life Safety Code, so one generator problem can be written up under either kind.
          &ldquo;Cited&rdquo; here means E0041 or E0015 ({formatCount(p.lampCited)} homes). The bigger &ldquo;{ANY_POWER_HEAT_WORDS}&rdquo; count
          ({formatCount(p.anyCited)} homes) has its own name. Don&rsquo;t add them.
        </li>
        <li>
          <b>The E tags started in 2017.</b> The rule had to be in place by November 15, 2017 (
          <a href={RULE_URL}>81 FR 63860</a>), and CMS sent inspectors the guide that defines both tags in June 2017 (
          <a href={MEMO_URL}>memo S&amp;C 17-29-ALL</a>). The first E0041 or E0015 row in CMS&rsquo;s file is from an inspection
          on {formatDay(FIRST_E_TAG_SURVEY)}. The file has {E_ROWS_BY_YEAR[2018]} such rows from 2018 and{" "}
          {formatCount(E_ROWS_BY_YEAR[2024])} from 2024, but it mostly keeps recent inspections, so that rise can&rsquo;t be read as
          a trend. This site uses only its three-year window and does not compare with earlier years.
        </li>
        <li>
          <b>States write these up differently.</b>{" "}
          {p.low && p.high
            ? `Among states with 50 or more homes, the share cited runs from ${share(p.low)} to ${share(p.high)}. `
            : ""}
          A low number can mean fewer problems or a different habit of writing them up, so compare homes inside one state.{" "}
          {WITHIN_STATE_SENTENCE} (A &quot;winter county&quot; is one the Winter Storm Elliott replay, Dec 2022, lists 3 or more
          different alert names for.) That is about {WITHIN_STATE.morePer100} more cited homes per 100. The 95% range for the{" "}
          {WITHIN_STATE.ratio} is {WITHIN_STATE.interval[0]} to {WITHIN_STATE.interval[1]} ({WITHIN_STATE.clusterInterval[0]} to{" "}
          {WITHIN_STATE.clusterInterval[1]} when whole counties are resampled); {WITHIN_STATE.zeroBoth} states had no cited home in either group. It stayed about{" "}
          {WITHIN_STATE.ratio} after also matching homes on ownership, size, chain and city vs rural. This does not show that cold
          weather causes citations: inspector habits, regional survey offices and building age can differ too. The next CMS
          release can test it again.
        </li>
        <li>
          <b>Alerts are not outages.</b> A warning says bad weather is forecast. It does not say the power went out. Real outage counts
          (EAGLE-I, by county) are shown only on the Uri 2021 and Elliott 2022 replays, not for tonight&rsquo;s alerts. A county
          count can&rsquo;t say whether one building lost power, and a county with no outage row may mean nobody was out or a gap in
          the record.
        </li>
        <li>
          <b>A county under an alert may be only partly covered.</b> The Weather Service lists every county an alert touches,
          even when it covers only part of it (a mountain zone, say). A home in that county may be outside the alert area.
        </li>
        <li>
          <b>Replays put today&rsquo;s citations on old storms.</b> They are not what anyone knew in 2021 or 2022, and they say
          nothing about what happened to any home. The replay maps use older county lines for Connecticut and Alaska, so I place
          Connecticut homes in their old county by location and Alaska homes by the area their county came from.
        </li>
        <li>
          <b>One release, one snapshot.</b> Every number is from the CMS release of {formatDay(p.release)}, and CMS updates about
          every two months. A home may have fixed things since.
        </li>
      </ol>
    </div>
  );
}

/** METHOD-LIMITS section 2: one question, written down before anyone runs it. */
export function PreStatedQuestion() {
  return (
    <section className={styles.prereg} aria-labelledby="prereg-title">
      <h3 id="prereg-title">One question a study could answer, written down before anyone runs it</h3>
      <p>
        <b>Question.</b> Inside one state, do counties where a bigger share of nursing homes were cited for E0041 or E0015 also
        have more customers without power in the same winter storm?
      </p>
      <p>
        <b>My guess, written Dec 18, 2026 (5:43 AM PT), before any outage data was joined to this site:</b> no clear link. A citation does not predict how a
        home does in a storm (the Michael study), and an outage is the grid&rsquo;s trouble, not the home&rsquo;s.
      </p>
      <p>
        <b>I will count the guess as wrong if</b> the link is positive in most of the states that have enough counties, with the
        range around the estimate staying above zero.
      </p>
      <p>
        <span className={styles.pill}>Not run</span> The replays now carry EAGLE-I county counts for two storms, but this comparison has
        not been run. It can say nothing about one home,
        and nothing about residents, because no resident outcomes are in these files.
      </p>
    </section>
  );
}
