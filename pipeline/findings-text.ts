import { CITED_TAGS, MIN_HOMES_FOR_HEADLINE, SAME_SHARE_POINTS, BIG_GAP_POINTS, type FindingsData, type SeverityTally } from './findings';

export type Finding = {
  id: 'repeat' | 'state-gap' | 'no-correction-date' | 'winter-counties';
  title: string;
  /** One sentence a 6th grader can read. */
  sentence: string;
  /** Plain-words limit on what the number means. */
  caution: string;
  /** The exact filter, written like a database query, so anyone can re-run it on the published files. */
  query: string;
  /** One of the two findings picked for the Devpost text and the video. */
  strongest: boolean;
};
export type FindingsFile = { release: string; definitions: string[]; findings: Finding[]; data: FindingsData };

const NAMES: Record<string, string> = {
  AK: 'Alaska', AL: 'Alabama', AR: 'Arkansas', AZ: 'Arizona', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DC: 'Washington, D.C.', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', GU: 'Guam', HI: 'Hawaii', IA: 'Iowa', ID: 'Idaho',
  IL: 'Illinois', IN: 'Indiana', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', MA: 'Massachusetts', MD: 'Maryland',
  ME: 'Maine', MI: 'Michigan', MN: 'Minnesota', MO: 'Missouri', MP: 'Northern Mariana Islands', MS: 'Mississippi',
  MT: 'Montana', NC: 'North Carolina', ND: 'North Dakota', NE: 'Nebraska', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NV: 'Nevada', NY: 'New York', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', VA: 'Virginia', VI: 'U.S. Virgin Islands', VT: 'Vermont', WA: 'Washington', WI: 'Wisconsin',
  WV: 'West Virginia', WY: 'Wyoming',
};
const nameOf = (state: string) => NAMES[state] ?? state;
const n = (value: number) => value.toLocaleString('en-US');
const list = (items: string[]) =>
  items.length <= 2 ? items.join(' and ') : `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
const top = (counts: Record<string, number>, size: number) =>
  Object.entries(counts).slice(0, size).map(([state, count]) => `${nameOf(state)} (${n(count)})`);

const TAGS = CITED_TAGS.map((tag) => `'${tag}'`).join(', ');

export function buildFindingsFile(data: FindingsData): FindingsFile {
  const { window } = data;
  const inWindow = `c.survey_date BETWEEN '${window.from}' AND '${window.through}'`;
  const eTags = `c.tag IN (${TAGS})`;
  const headline = data.states.filter((row) => row.homes >= MIN_HOMES_FOR_HEADLINE);
  const highest = headline[0];
  const emptyBig = data.states.filter((row) => row.cited === 0 && row.homes >= MIN_HOMES_FOR_HEADLINE);
  const w = data.winter;
  const gap = w.winterSharePercent - w.otherSharePercent;
  const direction =
    Math.abs(gap) <= SAME_SHARE_POINTS
      ? 'about the same'
      : `${Math.abs(gap) <= BIG_GAP_POINTS ? 'a bit ' : ''}${gap > 0 ? 'higher' : 'lower'}`;

  const repeat: Finding = {
    id: 'repeat',
    title: 'Cited more than once',
    sentence:
      `${n(data.repeat.homes)} nursing homes were cited for emergency power or emergency planning (tags E0041 or E0015) on two or more different inspection days ` +
      `in the last three years, so a citation like that came up again.`,
    caution:
      `That is ${data.citedHomes === 0 ? 0 : ((data.repeat.homes / data.citedHomes) * 100).toFixed(1)}% of the ${n(data.citedHomes)} cited homes. ` +
      `A citation says an inspector wrote it up; it does not say anyone was hurt. The two tags can be mixed: E0041 on one day and E0015 on another counts. ` +
      `Counting CMS inspection rounds instead of days, ${n(data.repeat.twoOrMoreCycles)} cited homes were cited in two or more rounds, and ${n(data.repeat.repeatAndTwoCycles)} homes are in both counts. ` +
      `${n(data.repeat.threeOrMoreDays)} homes were cited on three or more days. Most repeats are in ${list(top(data.repeat.byState, 4))}.`,
    query:
      `SELECT COUNT(*) FROM homes h WHERE (SELECT COUNT(DISTINCT c.survey_date) FROM citations c ` +
      `WHERE c.ccn = h.ccn AND ${eTags} AND ${inWindow}) >= 2;`,
    strongest: true,
  };

  const stateGap: Finding = {
    id: 'state-gap',
    title: 'Where the citations are',
    sentence: highest
      ? `In ${nameOf(highest.state)}, ${highest.cited} of ${highest.homes} nursing homes (${highest.sharePercent}%) were cited for emergency power or emergency planning (tags E0041 or E0015), ` +
        `but in ${emptyBig.length === 0 ? 'some states' : `${list(emptyBig.map((row) => nameOf(row.state)))} (${emptyBig.length} states with ${MIN_HOMES_FOR_HEADLINE}+ homes)`} not one home was.`
      : 'No state has enough homes to rank.',
    caution:
      `Across the country ${data.citedSharePercent}% of homes (${n(data.citedHomes)} of ${n(data.homes)}) were cited. ` +
      `A gap this big may come from how each state's inspectors write up these rules, not only from how ready the homes are. ` +
      `This data cannot tell which. ${data.statesWithNoCitedHomes.length} places had zero cited homes (${data.statesWithNoCitedHomes.join(', ')}). ` +
      `The sentence only names states with ${MIN_HOMES_FOR_HEADLINE}+ homes. No Census population file was in the project data, so there is no homes-per-10,000-people number.`,
    query:
      `SELECT h.state, COUNT(*) AS homes, COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM citations c WHERE c.ccn = h.ccn AND ${eTags} AND ${inWindow})) AS cited ` +
      `FROM homes h GROUP BY h.state ORDER BY cited * 1.0 / COUNT(*) DESC;`,
    strongest: true,
  };

  const noDate: Finding = {
    id: 'no-correction-date',
    title: 'No correction date listed',
    sentence:
      `${n(data.noCorrectionDate.citedHomes)} nursing homes were cited for emergency power or emergency planning (tags E0041 or E0015) and CMS lists no correction date for it; ` +
      `${n(data.noCorrectionDate.anyPowerOrHeatHomes)} homes have some power or heat citation (including generator tests) with no correction date listed.`,
    caution:
      `"No correction date listed" is not the same as "still not fixed". It only means the date column is blank in the CMS file, and a recent inspection may not have a date yet. ` +
      `E0041/E0015 homes are in ${list(Object.keys(data.noCorrectionDate.citedByState).map(nameOf))}. ` +
      `The ${n(data.noCorrectionDate.anyPowerOrHeatHomes)}-home count (any power or heat citation) is in ${n(Object.keys(data.noCorrectionDate.anyPowerOrHeatByState).length)} states; the biggest are ${list(top(data.noCorrectionDate.anyPowerOrHeatByState, 4))}. Counts only, no home names.`,
    query:
      `SELECT COUNT(DISTINCT c.ccn) FROM citations c WHERE ${eTags} AND c.correction_date IS NULL AND ${inWindow};  ` +
      `(any power or heat citation: drop the tag filter and keep the other two conditions)`,
    strongest: false,
  };

  const winter: Finding = {
    id: 'winter-counties',
    title: 'Homes in counties with 3 or more kinds of winter alerts',
    sentence:
      `In the Winter Storm Elliott replay, ${n(w.winterHomes)} nursing homes were in counties with ${w.alertTypesNeeded} or more kinds of winter alerts, ` +
      `and ${w.winterSharePercent}% of them were cited for E0041 or E0015, which is ${direction === 'about the same' ? direction + ' as' : direction + ' than'} the ${w.otherSharePercent}% of homes everywhere else (different states, so not a cause).`,
    caution:
      `${n(w.winterCited)} of ${n(w.winterHomes)} homes in ${n(w.winterCounties)} winter counties, against ${n(w.otherCited)} of ${n(w.otherHomes)} elsewhere. The alerts do not cause the citations. They are only two lists put side by side, and the two groups are different states. ` +
      `Counting any power or heat citation (including generator tests), it is ${w.winterAnyPowerOrHeatSharePercent}% in the winter counties and ${w.otherAnyPowerOrHeatSharePercent}% elsewhere. ` +
      `"Kinds of alerts" means different alert names the replay lists for a county (like Wind Chill Warning and Winter Storm Warning).`,
    query:
      `SELECT COUNT(*) AS homes, COUNT(*) FILTER (WHERE cited) AS cited FROM homes h JOIN replay_counties r ON r.fips = replay_county(h) ` +
      `WHERE r.replay = 'elliott-2022' AND CARDINALITY(r.events) >= ${w.alertTypesNeeded};  (events = public-data/storms/elliott-2022.json counties[].events)`,
    strongest: false,
  };

  return {
    release: data.release,
    definitions: [
      `Cited = CMS lists the home with tag E0041 (emergency and standby power) or E0015 (planning for staff and patients in an emergency) on a survey from ${window.from} through ${window.through}.`,
      'Separate inspections = different survey dates (days an inspector visited). The count by CMS inspection round is in the note under finding 1.',
      'No correction date listed = the CMS Correction Date column is blank. It is not the same as still not fixed.',
      `Winter county = the storm replay lists ${data.winter.alertTypesNeeded} or more different alert names for it.`,
      'All numbers come from the CMS nursing-home files only. No outside numbers.',
    ],
    findings: [repeat, stateGap, noDate, winter],
    data,
  };
}

const pct = (part: number, whole: number) => (whole === 0 ? '0' : ((part / whole) * 100).toFixed(1));

function severityRows(label: string, tally: SeverityTally): string[] {
  const letters = Object.entries(tally.byLetter).map(([letter, count]) => `${letter} ${n(count)}`).join(', ');
  const complaint = tally.complaintOnly + tally.both;
  return [
    `| ${label} | ${n(tally.citations)} | ${letters} | ${n(tally.byLetter.F ?? 0)} (${pct(tally.byLetter.F ?? 0, tally.citations)}%) | ${n(tally.gOrHigher)} | ${n(complaint)} (${pct(complaint, tally.citations)}%) |`,
  ];
}

/** The severity and complaint split, written for docs/FINDINGS.md (not a headline finding). */
export function renderSeveritySection(data: FindingsData): string[] {
  const { window } = data;
  const inWindow = `survey_date BETWEEN '${window.from}' AND '${window.through}'`;
  const cited = data.severity.cited;
  return [
    '## How serious the citations were, and how they were found',
    '',
    `Counts are citation rows, not homes. CMS release ${data.release}, surveys from ${window.from} through ${window.through}.`,
    '',
    '| Which rows | Rows | By CMS letter | Letter F | Letter G or higher | Complaint-driven |',
    '| --- | ---: | --- | ---: | ---: | ---: |',
    ...severityRows('E0041 or E0015 (the headline "cited")', data.severity.cited),
    ...severityRows('Any power or heat tag', data.severity.any),
    '',
    `**Of ${n(cited.citations)} E0041/E0015 citations, ${n(cited.byLetter.F ?? 0)} are letter F and ${n(cited.gOrHigher)} are G or higher. ` +
      `${n(cited.complaintOnly + cited.both)} came from a complaint investigation (${n(cited.both)} of them also marked standard).**`,
    '',
    'What the letters mean (CMS scope and severity grid): the letter has two parts, how many residents could be touched (one place, a pattern, or widespread) and how bad. ' +
      'F means widespread, no actual harm, but the inspector found it could cause more than minimal harm. ' +
      'G means one place, and actual harm happened. Letters G to I are actual harm; J to L are immediate jeopardy. ' +
      'Source: the CMS Provider Data Catalog data dictionary, https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf (field "Scope Severity Code").',
    '',
    'Careful: a letter is the inspector\'s judgment on one day. Most power and heat citations are F, so F alone does not tell two homes apart. A complaint row was written during an investigation of a complaint; a standard row was written during the home\'s regular inspection.',
    '',
    'Exact query:',
    '',
    '```sql',
    'SELECT c.scope_severity,',
    '       COUNT(*) AS citations,',
    '       SUM(c.complaint_survey) AS complaint_rows,',
    '       SUM(c.standard_survey AND c.complaint_survey) AS both_rows',
    'FROM citations c',
    `WHERE c.tag IN (${TAGS}) AND c.${inWindow}`,
    'GROUP BY c.scope_severity ORDER BY c.scope_severity;',
    '```',
    '',
    'Run it on the `/research/dataset/citations?format=csv` file (columns `scope_severity`, `standard_survey`, `complaint_survey`). For all power and heat rows, drop the `tag` filter.',
    '',
  ];
}

export function renderFindingsMarkdown(file: FindingsFile): string {
  const { data } = file;
  const lines: string[] = [
    '# Findings from the CMS data',
    '',
    `CMS release ${file.release}. Made by \`npx vite-node --script scripts/findings.ts\`; re-computed from the raw CMS files by \`python3 scripts/verify-findings.py\` (a second, separate script). The numbers below are copied from \`public-data/findings.json\`, never typed by hand.`,
    '',
    'A citation says a federal inspector wrote it up. It does not say anyone was harmed.',
    '',
    '## How the words are used',
    '',
    ...file.definitions.map((line) => `- ${line}`),
    '',
  ];
  file.findings.forEach((finding, index) => {
    lines.push(
      `## ${index + 1}. ${finding.title}${finding.strongest ? '  ⭐ one of the 2 strongest' : ''}`,
      '',
      `**${finding.sentence}**`,
      '',
      `Careful: ${finding.caution}`,
      '',
      'Exact query:',
      '',
      '```sql',
      finding.query,
      '```',
      '',
    );
  });
  lines.push(
    ...renderSeveritySection(data),
    '## State table (share of homes cited for E0041 or E0015)',
    '',
    '| Rank | State | Homes | Cited | Share |',
    '| ---: | --- | ---: | ---: | ---: |',
    ...data.states.map((row) => `| ${row.rank} | ${row.state} | ${n(row.homes)} | ${n(row.cited)} | ${row.sharePercent}% |`),
    '',
    '## Repeat homes by state (cited on 2+ inspection days)',
    '',
    '| State | Homes |',
    '| --- | ---: |',
    ...Object.entries(data.repeat.byState).map(([state, count]) => `| ${state} | ${n(count)} |`),
    '',
    '## No correction date listed, by state (counts only)',
    '',
    '| State | E0041/E0015 homes | Any power or heat citation homes |',
    '| --- | ---: | ---: |',
    ...Object.keys(data.noCorrectionDate.anyPowerOrHeatByState).map(
      (state) => `| ${state} | ${n(data.noCorrectionDate.citedByState[state] ?? 0)} | ${n(data.noCorrectionDate.anyPowerOrHeatByState[state] ?? 0)} |`,
    ),
    '',
  );
  return lines.join('\n');
}
