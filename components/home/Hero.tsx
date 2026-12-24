import Link from "next/link";
import { CITED_WORDS, formatDay, formatStamp, place, type CountySummary, type LoadedAlerts, type Tonight, formatCount } from "@/lib/data";

/** What the site does and who it is for, in one sentence. */
const WHAT_IT_DOES =
  "Lights On matches National Weather Service winter alerts to federal inspection records, so emergency managers, first responders and families know which nursing homes to call first.";

function Try({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <p className="go">
      <Link className="btn" href={href}>
        {children}
      </Link>
    </p>
  );
}

/** Shown when there is no headline number to lead with: the feed is down, or no winter alert is active. The button opens a real past storm. */
function QuietHero({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="lede hm-hero is-quiet">
      <div className="wrap">
        <h1>{title}</h1>
        <p className="hm-what">{WHAT_IT_DOES}</p>
        <Try href="/storm/uri-2021">Replay Winter Storm Uri</Try>
        <p className="after">{children}</p>
      </div>
    </section>
  );
}

/** The county the button opens: first on the list, as long as it has a cited home inside the alert area. */
function firstCounty(tonight: Tonight): CountySummary | null {
  const top = tonight.counties[0];
  return top && top.inside.lampCited > 0 ? top : null;
}

/** The first screen: the headline, one sentence, one button that opens a real call list, and tonight's real map. */
export function Hero({ alerts, tonight, release, children }: { alerts: LoadedAlerts; tonight: Tonight; release: string; children?: React.ReactNode }) {
  const t = tonight.totals;
  if (alerts.source === "none") {
    return (
      <QuietHero title="The National Weather Service alert feed is not answering right now.">
        You can still <Link href="/search">look up any nursing home</Link>.
      </QuietHero>
    );
  }
  const saved = alerts.source === "snapshot";
  if (t.counties === 0) {
    return (
      <QuietHero title={saved ? "The last saved NWS copy showed no winter weather alerts." : "No winter weather alerts are active right now."}>
        {alerts.asOf ? (
          <>
            Alerts as of {formatStamp(alerts.asOf)}
            {saved ? <span className="saved"> (saved copy)</span> : null}. Inspections from CMS data released {formatDay(release)}.
          </>
        ) : null}
      </QuietHero>
    );
  }
  const one = t.inside.lampCited === 1;
  const first = firstCounty(tonight);
  return (
    <section className="lede hm-hero">
      <div className="wrap hm-first">
        <div className="hm-words">
          <h1>
            <em data-testid="hero-inside-cited">{formatCount(t.inside.lampCited)}</em> nursing {one ? "home" : "homes"} inside{" "}
            {saved ? "the last saved" : "tonight’s"} winter alerts {one ? "was" : "were"} {CITED_WORDS}.
          </h1>
          <p className="hm-what">{WHAT_IT_DOES}</p>
          {first ? (
            <Try href={`/county/${first.fips}#list`}>
              See who to call first in {place(first.fips).countyFull}, {first.stateCode}
            </Try>
          ) : (
            <Try href="/storm/uri-2021">Replay Winter Storm Uri</Try>
          )}
          <p className="hm-note">A citation is a warning sign, not a prediction.</p>
        </div>
        {children}
      </div>
    </section>
  );
}
