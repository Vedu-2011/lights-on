import Link from "next/link";
import { levelWords, pastStormLine } from "@/lib/alerts/past-storms";
import { loadStormFile, STORM_IDS } from "@/components/storm/replay";
import type { Home } from "@/lib/schema";

const NAMES: Record<string, string> = { "uri-2021": "Winter Storm Uri (Feb 2021)", "elliott-2022": "Winter Storm Elliott (Dec 2022)" };

/** How this home's county did in the two saved storms. Today's citations, laid over a past storm. */
export async function PastStorms({ home }: { home: Home }) {
  const files = await Promise.all(STORM_IDS.map((id) => loadStormFile(id)));
  const lines = STORM_IDS.flatMap((id, i) => {
    const file = files[i];
    const line = file ? pastStormLine(id, NAMES[id]!, { steps: file.steps ?? [] }, home) : null;
    return line ? [line] : [];
  });
  if (!lines.length) return null;
  return (
    <section className="wrap" aria-labelledby="past-storms">
      <h2 id="past-storms" style={{ marginBottom: 12 }}>This county in past storms</h2>
      <ul>
        {lines.map((l) => (
          <li key={l.stormId}>
            <b>{l.name}:</b>{" "}
            {l.level
              ? `under ${levelWords(l.level)} (${l.highestEvent}), ${l.level === "warning" ? `about ${l.warningHours} hours under a warning` : `about ${l.alertHours} hours under an alert`}; `
              : "no winter alert for this county; "}
            {l.outageText}.{" "}
            <Link href={`/storm/${l.stormId}`}>Replay</Link>
          </li>
        ))}
      </ul>
      <p className="sevkey">
        The citations on this page are today&apos;s (CMS file, Dec 2026), not what inspectors knew then. Hours are counted from 6-hour snapshots, so they can be off by up to 6 hours.{" "}
        <Link href="/method">How this works</Link>.
      </p>
    </section>
  );
}
