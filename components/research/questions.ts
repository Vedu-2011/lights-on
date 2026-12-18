/**
 * Open questions a study could test. Each one names the data it needs and whether that data is public.
 * None of these are answered by Lights On. They are where the data here stops.
 */
export type OpenQuestion = {
  id: string;
  question: string;
  why: string;
  /** Data the study needs. "access" = needs an approved data request, not a download. */
  data: { name: string; access: "public" | "access" }[];
  design: string;
};

export const OPEN_QUESTIONS: OpenQuestion[] = [
  {
    id: "transfers",
    question:
      "In counties with a large power outage, do homes cited for E0041 or E0015 send more residents to the hospital than uncited homes in the same county?",
    why: "This is the question a citation is supposed to answer. A 2026 study of one hurricane found preparedness citations did not predict outcomes, so it needs testing in winter storms too.",
    data: [
      { name: "EAGLE-I county outages, 2014–2025 (customers out every 15 minutes)", access: "public" },
      { name: "CMS citation files from before each storm", access: "public" },
      { name: "Medicare claims or the Minimum Data Set for hospital transfers (through ResDAC)", access: "access" },
    ],
    design: "Compare cited and uncited homes in the same county, before and after each outage (difference-in-differences).",
  },
  {
    id: "state-tags",
    question: "How much of the gap between states comes from how inspectors write citations, not from the homes?",
    why: "On this site the share of homes cited for E0041 or E0015 changes a lot from state to state. If inspectors in some states use other tags for the same problem, state comparisons mislead.",
    data: [
      { name: "CMS fire safety and health citation files (all tags, not only power)", access: "public" },
      { name: "CMS Payroll-Based Journal staffing, to compare homes that look alike", access: "public" },
    ],
    design: "For homes that look alike (size, staffing, owner type), compare which tags each state's inspectors use.",
  },
  {
    id: "blank-dates",
    question: "How long does a citation stay with no correction date listed, and does that predict the same citation at the next inspection?",
    why: "This site never treats a blank date as \"not fixed\". Watching the same citation across releases would show what a blank date usually means.",
    data: [{ name: "The monthly CMS releases, saved over a year or more (same three files)", access: "public" }],
    design: "Follow each citation across releases: when a date appears, and whether the tag comes back next cycle.",
  },
  {
    id: "after-storms",
    question: "After a big winter storm, do inspectors cite E0041 and E0015 more often in the states it hit?",
    why: "If citations go up after storms, today's citation map partly shows where storms already hit, not only where problems are.",
    data: [
      { name: "CMS citation files covering 2019–2025", access: "public" },
      { name: "Iowa Environmental Mesonet alert archive (the replays here use it)", access: "public" },
    ],
    design: "Compare citation rates before and after Uri (2021) and Elliott (2022) in states inside and outside each storm.",
  },
  {
    id: "outage-match",
    question: "How well does a county outage count tell you whether one nursing home lost power?",
    why: "EAGLE-I counts customers out by county. A study using it as each home's exposure needs to know how often that is right.",
    data: [
      { name: "EAGLE-I county outages", access: "public" },
      { name: "Home-level outage reports, like the Texas homes' reports used in the 2025 Winter Storm Uri study", access: "access" },
    ],
    design: "For one storm, check county outage size against which homes said they lost power.",
  },
];
