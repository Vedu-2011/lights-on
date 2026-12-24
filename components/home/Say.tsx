import Link from "next/link";
import { AlertTypes, levelsInUse } from "@/components/ui/AlertTypes";
import { formatCount, formatDay, plural, type LoadedAlerts, type Tonight } from "@/lib/data";
import type { Proof } from "./proof";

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
    <Link className="hm-record" href={`/home/${proof.ccn}`}>
      <span className="hm-rec-top">{cited === 1 ? "The one" : `One of the ${formatCount(cited)}`}</span>
      <span className="hm-rec-name">{proof.name}</span>
      <span>{proof.where}</span>
      <span>
        <b>Cited for</b> {proof.label} (tag {proof.tag})
      </span>
      <span>
        <b>Inspected</b> {proof.date}
      </span>
      <span className="hm-rec-fix">{proof.fix}</span>
      <span className="hm-rec-more">Read its full record</span>
    </Link>
  );
}

/** What the headline counts: the two totals behind it, what "cited" means, one real record, and the split by alert type. */
export function Say({ alerts, tonight, release, proof }: { alerts: LoadedAlerts; tonight: Tonight; release: string; proof: Proof | null }) {
  const saved = alerts.source === "snapshot";
  const t = tonight.totals;
  const be = (n: number) => (saved ? (n === 1 ? "was" : "were") : n === 1 ? "is" : "are");
  return (
    <section className="lede hm-part hm-say" aria-labelledby="say-title">
      <div className="wrap hm-cols">
        <div>
          <h2 id="say-title">What the number counts</h2>
          <p data-testid="hero-setup">
            {saved ? <>In the last saved NWS copy, </> : null}
            <strong>{plural(t.counties, "county", "counties")}</strong> {be(t.counties)} under winter weather {levelsInUse(tonight.byLevel)}.{" "}
            <strong data-testid="hero-inside">{formatCount(t.inside.homes)}</strong> nursing {t.inside.homes === 1 ? "home" : "homes"}{" "}
            {be(t.inside.homes)} inside the alert areas. <a href="#tonight-map">See the counties</a>
          </p>
          <p>
            Cited means a federal inspector wrote it up in the last three years. It doesn&apos;t mean a home will lose heat tonight. It tells you
            who to call first.
          </p>
          {proof ? <Record proof={proof} cited={t.inside.lampCited} /> : null}
        </div>
        <div>
          <AlertTypes tonight={tonight} asOf={alerts.asOf} saved={saved} />
          <CountyWide t={t} />
          <p className="after">Inspections from CMS data released {formatDay(release)}.</p>
          {saved ? (
            <p className="after">
              <span className="saved">The live NWS feed did not answer, so this is the last saved copy.</span> Some of these alerts may have
              ended, and new ones may have started.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
