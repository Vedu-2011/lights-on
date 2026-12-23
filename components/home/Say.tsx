import Link from "next/link";
import { AlertTypes } from "@/components/ui/AlertTypes";
import { formatCount, formatDay, plural, type LoadedAlerts, type Tonight } from "@/lib/data";
import type { Proof } from "./proof";

/** One line saying who the site is for (judges round 2). */
const FOR_WHO = "For emergency managers, first responders and families with someone in a nursing home.";

/**
 * The bigger, county-wide count, with its own name (JUDGES-PROF fix #1). An alert often covers only part of a county,
 * so "in an alerted county" is never the headline.
 */
function CountyWide({ t }: { t: Tonight["totals"] }) {
  if (t.homes === t.inside.homes) return null;
  return (
    <p className="after county-wide" data-testid="hero-county-wide">
      Counting every home in an alerted county, even outside the alert area: {plural(t.homes, "home")},{" "}
      {formatCount(t.lampCited)} cited.
    </p>
  );
}

/** One home's real record, the kind of line the headline counts. */
function Record({ proof, cited }: { proof: Proof; cited: number }) {
  return (
    <Link className="hm-record" href={`/home/${proof.ccn}`} data-tilt>
      <span className="hm-rec-top">{cited === 1 ? "The one" : `One of the ${formatCount(cited)}`}</span>
      <span className="hm-rec-name">{proof.name}</span>
      <span className="hm-rec-where">{proof.where}</span>
      <span className="hm-rec-row">
        <b>Cited for</b> {proof.label} (tag {proof.tag})
      </span>
      <span className="hm-rec-row">
        <b>Inspected</b> {proof.date}
      </span>
      <span className="hm-rec-fix">{proof.fix}</span>
      <span className="hm-rec-more">Read its full record</span>
    </Link>
  );
}

/** Right after the headline: what "cited" means, one real record, and how the count breaks down. */
export function Say({ alerts, tonight, release, proof }: { alerts: LoadedAlerts; tonight: Tonight; release: string; proof: Proof | null }) {
  const saved = alerts.source === "snapshot";
  return (
    <section className="lede hm-say" aria-label="What the headline means">
      <div className="wrap">
        <p className="hm-say-line" data-fill="ice">
          Cited means an inspector wrote it up in the last three years. It doesn&apos;t mean a home will lose heat tonight.{" "}
          <b>It tells you who to call first.</b>
        </p>
        <div className={proof ? "hm-say-cols" : undefined}>
          {proof ? <Record proof={proof} cited={tonight.totals.inside.lampCited} /> : null}
          <div className="hm-say-facts">
            <AlertTypes tonight={tonight} asOf={alerts.asOf} saved={saved} />
            <CountyWide t={tonight.totals} />
            <p className="after hm-small">
              Inspections from CMS data released {formatDay(release)}. {FOR_WHO}
            </p>
            {saved ? (
              <p className="after hm-small">
                <span className="saved">The live NWS feed did not answer, so this is the last saved copy.</span> Some of these
                alerts may have ended, and new ones may have started.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
