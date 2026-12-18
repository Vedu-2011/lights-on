/**
 * Winter counties compared inside each state (hs6 VALIDATION-3 part 1, Dec 18, 2026; scripts and outputs in hs6's scratch
 * folder v3/within_state.py). Mantel-Haenszel by state over the 19 states with 20+ homes in both groups; county-cluster
 * bootstrap 2,000 resamples, seed 20261218. Planner decision (Dec 18 noon): this replaces the pooled all-states split
 * everywhere, and always says "higher in 9 states, lower in 6".
 */
export const WITHIN_STATE = {
  states: 19,
  ratio: "1.4",
  morePer100: "4.0",
  /** 95% interval of the Mantel-Haenszel rate ratio (1.22–1.69), rounded. */
  interval: ["1.2", "1.7"],
  /** 95% range when whole counties are resampled (1.12–1.81), rounded. */
  clusterInterval: ["1.1", "1.8"],
  higher: 9,
  lower: 6,
  /** States with no cited home in either group; they add nothing. */
  zeroBoth: 4,
} as const;

/** hs6's suggested sentence, word for word, with the two counts it requires. */
export const WITHIN_STATE_SENTENCE =
  `Inside the same state, homes in counties with 3+ kinds of winter alerts were cited about ${WITHIN_STATE.ratio} times as often ` +
  `as other homes in that state (${WITHIN_STATE.states} states compared). The direction was not the same everywhere: higher in ` +
  `${WITHIN_STATE.higher} states, lower in ${WITHIN_STATE.lower}.`;

export const NOT_A_CAUSE = "This does not show that cold weather causes citations.";

/** The detail behind the sentence, for the finding's "careful" line and the limits list. */
export const WITHIN_STATE_DETAIL =
  `That is about ${WITHIN_STATE.morePer100} more cited homes per 100. The 95% range for the ${WITHIN_STATE.ratio} is ` +
  `${WITHIN_STATE.interval[0]} to ${WITHIN_STATE.interval[1]} (${WITHIN_STATE.clusterInterval[0]} to ${WITHIN_STATE.clusterInterval[1]} ` +
  `when whole counties are resampled). ` +
  `${WITHIN_STATE.zeroBoth} of the ${WITHIN_STATE.states} states had no cited home in either group. ` +
  `"Winter county" means the Winter Storm Elliott (Dec 2022) replay lists 3 or more different alert names for it. ` +
  `The result stayed about ${WITHIN_STATE.ratio} after also matching homes on ownership, size, chain and city vs rural. ` +
  `${NOT_A_CAUSE} Inspector habits, regional survey offices and building age can differ too.`;
