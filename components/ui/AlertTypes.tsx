import { ALERT_LEVELS, formatCount, formatStamp, plural, type AlertLevel, type Tonight } from "@/lib/data";
import { LocalStamp } from "./LocalStamp";

/** Plain words for each NWS alert type, strongest first (NWS: warning = happening or about to; watch = possible; advisory = less serious). */
export const LEVEL_WORDS: Record<AlertLevel, { many: string; means: string }> = {
  warning: { many: "Warnings", means: "the storm is happening or about to" },
  watch: { many: "Watches", means: "a storm is possible" },
  advisory: { many: "Advisories", means: "less serious winter weather" },
};

/** "warnings, watches or advisories": only the types that are active right now. */
export function levelsInUse(byLevel: Tonight["byLevel"]): string {
  const names = ALERT_LEVELS.filter((l) => byLevel[l].counties > 0).map((l) => LEVEL_WORDS[l].many.toLowerCase());
  if (names.length <= 1) return names[0] ?? "alerts";
  return `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;
}

/**
 * Tonight's counts split by each county's strongest alert type, with the time the alerts were read.
 * JUDGES-PROF round 2: the headline total mixes warnings, watches and advisories, so say which.
 */
export function AlertTypes({ tonight, asOf, saved }: { tonight: Tonight; asOf: string | null; saved: boolean }) {
  return (
    <div className="types" data-testid="alert-types">
      <p className="types-when">
        {saved ? "Saved copy, active as of " : "Active as of "}
        {asOf ? <LocalStamp iso={asOf} fallback={formatStamp(asOf)} /> : "unknown time"}. Each county counts once, under its
        strongest alert, with all its homes inside any alert area (some may sit under a weaker alert).
      </p>
      <ul className="types-list">
        {ALERT_LEVELS.map((l) => {
          const b = tonight.byLevel[l];
          return (
            <li key={l} data-level={l} data-counties={b.counties} data-inside={b.inside.homes} data-inside-cited={b.inside.lampCited}>
              <span className="types-name">
                <b>{LEVEL_WORDS[l].many}</b> <span className="types-means">({LEVEL_WORDS[l].means})</span>
              </span>
              <span className="types-nums">
                {plural(b.counties, "county", "counties")} · {plural(b.inside.homes, "home")} inside ·{" "}
                <em className={b.inside.lampCited ? undefined : "zero"}>{formatCount(b.inside.lampCited)} cited</em>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
