/**
 * Pure: the words on each page's share card (Open Graph image). One sentence that matters + where the data is from.
 * Kept apart from the image code so tests can check the wording without drawing anything.
 */
import { formatCount, plural } from "@/lib/data/format";

export type ShareText = {
  /** Small line above the sentence (place or alert). */
  kicker: string;
  /** The one sentence that matters. */
  sentence: string;
  /** Data date line at the bottom. */
  foot: string;
};

const CITED = "cited by federal inspectors for emergency power or supplies";

export function cmsFoot(release: string | null): string {
  return release ? `CMS inspection data released ${release}` : "CMS inspection data";
}

/** `inside` = homes inside the alert areas (the headline, same as /api/v1/tonight totals.inside); homes/lampCited = whole alerted counties. */
export type TonightCounts = { counties: number; homes: number; lampCited: number; inside: { homes: number; lampCited: number } };

/** Where the alerts came from (same values as LoadedAlerts.source). */
export type AlertSource = "live" | "snapshot" | "sample" | "none";

const KICKER_TONIGHT = "Tonight's winter alerts";
const LOOK_UP = "You can still look up any nursing home's power and emergency-supply citations.";

/** Same three cases as the / headline: feed down, saved copy, live. */
export function tonightShare(t: TonightCounts, source: AlertSource, alertsAsOf: string | null, release: string | null): ShareText {
  const saved = source === "snapshot";
  const asOf = alertsAsOf ? `NWS alerts as of ${alertsAsOf}${saved ? " (saved copy)" : ""}` : null;
  const foot = [asOf, cmsFoot(release)].filter(Boolean).join(" · ");
  if (source === "none") {
    return { kicker: KICKER_TONIGHT, sentence: `The National Weather Service alert feed is not answering right now. ${LOOK_UP}`, foot };
  }
  if (t.counties === 0) {
    const none = saved ? "The last saved NWS copy showed no winter weather alerts." : "No winter weather alerts are active right now.";
    return { kicker: KICKER_TONIGHT, sentence: `${none} ${LOOK_UP}`, foot };
  }
  const { homes, lampCited } = t.inside;
  const [is, homesAre, wasCited] = saved
    ? [t.counties === 1 ? "was" : "were", homes === 1 ? "home was" : "homes were", lampCited === 1 ? "was" : "were"]
    : [t.counties === 1 ? "is" : "are", homes === 1 ? "home is" : "homes are", lampCited === 1 ? "was" : "were"];
  return {
    kicker: saved ? "Last saved copy of the winter alerts" : KICKER_TONIGHT,
    sentence: `${saved ? "In the last saved NWS copy, " : ""}${plural(t.counties, "county", "counties")} ${is} under winter alerts. ${formatCount(homes)} nursing ${homesAre} inside the alert areas. ${formatCount(lampCited)} ${wasCited} ${CITED}.`,
    foot,
  };
}

/** County card top line when the county has no alert. Matches the county page's wording for each source. */
export function noAlertKicker(source: AlertSource): string {
  if (source === "snapshot") return "No winter alert here in the last saved NWS copy";
  if (source === "none") return "The NWS alert feed is not answering right now";
  return "No winter alert here right now";
}

export type CountyCounts = { countyFull: string; stateName: string; homes: number; lampCited: number };

export function countyShare(c: CountyCounts, alertHeadline: string | null, source: AlertSource, release: string | null): ShareText {
  const where = `${c.countyFull}, ${c.stateName}`;
  const sentence =
    c.homes === 0
      ? `${where}: the CMS file lists no Medicare or Medicaid nursing homes here.`
      : `${where}: ${plural(c.homes, "nursing home")}. ${formatCount(c.lampCited)} ${c.lampCited === 1 ? "was" : "were"} ${CITED}.`;
  return { kicker: alertHeadline ?? noAlertKicker(source), sentence, foot: cmsFoot(release) };
}

export type HomeShareInput = { name: string; place: string; citations: number; reason: string };

export function homeShare(h: HomeShareInput, release: string | null): ShareText {
  const sentence =
    h.citations === 0
      ? `${h.name}: no citations about emergency power, supplies, generators or wiring in the last 3 years.`
      : `${h.name}: ${plural(h.citations, "power or emergency-supply citation")} in the last 3 years. ${capitalize(h.reason)}.`;
  return { kicker: h.place, sentence, foot: cmsFoot(release) };
}

export type StormShareInput = { title: string; peakLabel: string; counties: number; homes: number; cited: number; texas: boolean };

export function stormShare(s: StormShareInput): ShareText {
  const area = s.texas ? `${plural(s.counties, "Texas county", "Texas counties")} under a warning` : `${plural(s.counties, "county", "counties")} under an alert`;
  return {
    kicker: `${s.title} · replay`,
    sentence: `At its peak (${s.peakLabel}): ${area}, with ${plural(s.homes, "nursing home")} inside. ${formatCount(s.cited)} of them have been ${CITED} in the last 3 years.`,
    foot: "Today's 3-year CMS citations placed on the storm's NWS alert areas",
  };
}

function capitalize(s: string): string {
  const t = s.trim().replace(/\.$/, "");
  return t ? t[0]!.toUpperCase() + t.slice(1) : t;
}
