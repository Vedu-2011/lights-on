import Link from "next/link";
import { levelsInUse } from "@/components/ui/AlertTypes";
import { CITED_WORDS, formatCount, formatDay, formatStamp, plural, type LoadedAlerts, type Tonight } from "@/lib/data";

/** The power line: a still picture for phones, reduced motion and the first seconds; the live 3D line takes its place. */
export function LineArt({ slot, eager = false }: { slot: "hero" | "pin"; eager?: boolean }) {
  return (
    <div className="hm-line" data-line-slot={slot} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- one small see-through picture, already sized */}
      <img src="/clips/line.webp" srcSet="/clips/line-840.webp 840w, /clips/line.webp 1800w" sizes="(max-width: 767px) 420px, 1200px" alt="" width={1800} height={840} loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
  );
}

/** Shown when there is no headline number to lead with: the feed is down, or no winter alert is active. */
function QuietHero({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="lede hm-hero is-quiet">
      <LineArt slot="hero" eager />
      <div className="wrap">
        <h1>{title}</h1>
        <p className="after">{children}</p>
      </div>
    </section>
  );
}

/** The first screen: the headline, the number inside it, and one button. Everything else waits one scroll down. */
export function Hero({ alerts, tonight, release }: { alerts: LoadedAlerts; tonight: Tonight; release: string }) {
  const t = tonight.totals;
  const uri = <Link href="/storm/uri-2021">Winter Storm Uri</Link>;
  if (alerts.source === "none") {
    return (
      <QuietHero title="The National Weather Service alert feed is not answering right now.">
        You can still <Link href="/search">look up any nursing home</Link> or see how {uri} lines up with today&apos;s
        inspection records.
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
            {saved ? <span className="saved"> (saved copy)</span> : null}. Inspections from CMS data released{" "}
            {formatDay(release)}.{" "}
          </>
        ) : null}
        See how {uri} lines up with today&apos;s inspection records.
      </QuietHero>
    );
  }
  const be = (n: number) => (saved ? (n === 1 ? "was" : "were") : n === 1 ? "is" : "are");
  return (
    <section className="lede hm-hero">
      <LineArt slot="hero" eager />
      <div className="wrap">
        <h1>
          <span className="hm-setup">
            {saved ? <>In the last saved NWS copy, </> : null}
            <strong>{plural(t.counties, "county", "counties")}</strong> {be(t.counties)} under winter weather{" "}
            {levelsInUse(tonight.byLevel)}.{" "}
            <strong data-testid="hero-inside">{formatCount(t.inside.homes)}</strong> nursing{" "}
            {t.inside.homes === 1 ? "home" : "homes"} {be(t.inside.homes)} inside the alert areas.{" "}
          </span>
          <em className="hm-num" data-testid="hero-inside-cited">
            {formatCount(t.inside.lampCited)}
          </em>{" "}
          <span className="hm-claim">
            {t.inside.lampCited === 1 ? "was" : "were"} {CITED_WORDS} by federal inspectors.
          </span>
        </h1>
        <p className="go">
          <a className="btn" href="#tonight-map" data-magnetic>
            See the map and all {plural(t.counties, "county", "counties")}
          </a>
        </p>
      </div>
    </section>
  );
}
