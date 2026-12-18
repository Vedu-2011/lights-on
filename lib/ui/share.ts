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

const CITED = "cited by federal inspectors for emergency power or heat";

export function cmsFoot(release: string | null): string {
  return release ? `CMS inspection data released ${release}` : "CMS inspection data";
}

export type TonightCounts = { counties: number; homes: number; lampCited: number };

export function tonightShare(t: TonightCounts, alertsAsOf: string | null, release: string | null): ShareText {
  const foot = [alertsAsOf ? `NWS alerts as of ${alertsAsOf}` : null, cmsFoot(release)].filter(Boolean).join(" · ");
  if (t.counties === 0) {
    return {
      kicker: "Tonight's winter alerts",
      sentence: "No winter weather alerts are active right now. Look up any nursing home's power and heat citations.",
      foot,
    };
  }
  return {
    kicker: "Tonight's winter alerts",
    sentence: `${plural(t.counties, "county", "counties")} under winter alerts. ${formatCount(t.homes)} nursing ${t.homes === 1 ? "home" : "homes"} inside them. ${formatCount(t.lampCited)} ${t.lampCited === 1 ? "was" : "were"} ${CITED}.`,
    foot,
  };
}

export type CountyCounts = { countyFull: string; stateName: string; homes: number; lampCited: number };

export function countyShare(c: CountyCounts, alertHeadline: string | null, release: string | null): ShareText {
  const where = `${c.countyFull}, ${c.stateName}`;
  const sentence =
    c.homes === 0
      ? `${where}: the CMS file lists no Medicare or Medicaid nursing homes here.`
      : `${where}: ${plural(c.homes, "nursing home")}. ${formatCount(c.lampCited)} ${c.lampCited === 1 ? "was" : "were"} ${CITED}.`;
  return { kicker: alertHeadline ?? "No winter alert here right now", sentence, foot: cmsFoot(release) };
}

export type HomeShareInput = { name: string; place: string; citations: number; reason: string };

export function homeShare(h: HomeShareInput, release: string | null): ShareText {
  const sentence =
    h.citations === 0
      ? `${h.name}: no citations about emergency power, generators, wiring or heat in the last 3 years.`
      : `${h.name}: ${plural(h.citations, "power or heat citation")} in the last 3 years. ${capitalize(h.reason)}.`;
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
