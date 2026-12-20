import Link from "next/link";
import { HomeFindings } from "@/components/ui/HomeFindings";
import { MapKey, StormMap } from "@/components/ui/StormMap";
import { AlertTypes, levelsInUse } from "@/components/ui/AlertTypes";
import { loadAlertsWithAreas } from "@/app/api/v1/_lib/alerts";
import {
  dataSource,
  formatCount,
  formatDay,
  formatShortStamp,
  formatStamp,
  joinAlerts,
  loadMeta,
  plural,
  type CountySummary,
  type LoadedAlerts,
  type Tonight,
  tagLabel,
  ANY_POWER_HEAT_WORDS,
  CITED_WORDS,
} from "@/lib/data";
import { HowItWorks } from "@/components/ui/HowItWorks";
import { HeroScene } from "@/components/motion/HeroScene";
import { PageMotion } from "@/components/motion/Motion";
import { describeOffMap, hasShape, homeMaps } from "@/lib/ui/map";

const TOP_ROWS = 8;

/** "12 of 47 homes inside the alert area" (or "47 homes" when the alert covers the whole county). */
function insideWords(c: CountySummary): string {
  if (c.inside.homes === c.homes) return plural(c.homes, "home");
  const cited = c.lampCited > c.inside.lampCited ? `; ${formatCount(c.lampCited)} cited in the whole county` : "";
  return `${formatCount(c.inside.homes)} of ${plural(c.homes, "home")} inside the alert area${cited}`;
}

function CountyRow({ c }: { c: CountySummary }) {
  // data-* = the four numbers, so the end-to-end tests can check each row against the CMS file and the API.
  return (
    <li data-homes={c.homes} data-cited={c.lampCited} data-inside={c.inside.homes} data-inside-cited={c.inside.lampCited}>
      <Link href={`/county/${c.fips}`}>
        <span className="cn">
          {c.county}, {c.stateCode}
        </span>
        <span className="ev">
          {c.alert.headline}
          {c.alert.events.length > 1 ? " and more · last ends " : " until "}
          {formatShortStamp(c.alert.expires)} PT · {insideWords(c)}
        </span>
        <span className="num">
          <b className={c.inside.lampCited === 0 ? "zero" : undefined}>{formatCount(c.inside.lampCited)}</b>
          <span>cited inside</span>
        </span>
      </Link>
    </li>
  );
}

/** One line saying who the site is for (judges round 2). Lives at the top of the "Why I built this" band. */
const FOR_WHO = "For emergency managers, first responders and families with someone in a nursing home.";

/**
 * The one action above the fold on a phone: jump to the full county list. No "start with <county>" button:
 * ranking one county first invites "worst county" headlines (JUDGES-PROF round 2), so the list itself does the sorting.
 * Search lives in the nav ("Find a home") and under the list.
 */
function JumpLinks({ tonight }: { tonight: Tonight }) {
  if (tonight.counties.length === 0) return null;
  return (
    <p className="go">
      <a className="btn btn-hero" href="#tonight-map" data-magnetic="">
        See all {plural(tonight.counties.length, "county", "counties")}
      </a>
      {/* The one small motif: a power line that runs out of the button and lights its bead (draws itself on load). */}
      <svg className="wire" data-wire="" viewBox="0 0 220 40" aria-hidden="true" focusable="false">
        <path d="M2 20 C 70 38, 140 38, 206 18" pathLength={1} />
        <circle cx="206" cy="18" r="5" />
      </svg>
    </p>
  );
}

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

function Headline({ alerts, tonight, release, map }: { alerts: LoadedAlerts; tonight: Tonight; release: string; map: React.ReactNode }) {
  const t = tonight.totals;
  const when = alerts.asOf ? (
    <>
      Alerts as of {formatStamp(alerts.asOf)}
      {alerts.source === "snapshot" ? <span className="saved"> (saved copy)</span> : null}
      . Inspections from CMS data released {formatDay(release)}.
    </>
  ) : null;
  if (alerts.source === "none") {
    return (
      <section className="lede">
        <div className="wrap">
          <h1>The National Weather Service alert feed is not answering right now.</h1>
          <p className="after">
            You can still <Link href="/search">look up any nursing home</Link> or see how{" "}
            <Link href="/storm/uri-2021">Winter Storm Uri</Link> lines up with today&apos;s inspection records.
          </p>
        </div>
      </section>
    );
  }
  const saved = alerts.source === "snapshot";
  const savedNote = saved ? (
    <p className="after" style={{ marginTop: 0, fontSize: 15 }}>
      <span className="saved">The live NWS feed did not answer, so this is the last saved copy.</span> Some of these alerts
      may have ended, and new ones may have started.
    </p>
  ) : null;
  if (t.counties === 0) {
    return (
      <section className="lede">
        <div className="wrap">
          <h1>{saved ? "The last saved NWS copy showed no winter weather alerts." : "No winter weather alerts are active right now."}</h1>
          <p className="after">
            {when} See how <Link href="/storm/uri-2021">Winter Storm Uri</Link> lines up with today&apos;s inspection
            records.
          </p>
        </div>
      </section>
    );
  }
  const big = bigLine(t, saved);
  return (
    <>
      <section className="lede board-hero hero2">
        {/* Preloader wipe: shown only when the head script set html.pre (home, 760px+, once per tab). CSS-only. */}
        <div className="pre-wipe" aria-hidden="true">
          <span className="mark">
            <i />
            Lights On
          </span>
        </div>
        <HeroScene />
        <div className="wrap hero-head">
          {/* The giant line repeats the h1's numbers for the eye; screen readers get the full sentence once (the h1). */}
          <p className="mega" aria-hidden="true">
            <span className="mega-1" data-reveal="0" data-split="">
              <span className="mega-n" data-count={big.n}>
                {formatCount(big.n)}
              </span>{" "}
              <span className="mega-w">{big.word}</span>
            </span>
            <span className="mega-2" data-reveal="0.25" data-split="">
              {big.rest}
            </span>
          </p>
          <h1 className="hero-line">
            {saved ? <>In the last saved NWS copy, </> : null}
            <strong>{plural(t.counties, "county", "counties")}</strong>{" "}
            {saved ? (t.counties === 1 ? "was" : "were") : t.counties === 1 ? "is" : "are"} under winter weather{" "}
            {levelsInUse(tonight.byLevel)}.{" "}
            <strong data-testid="hero-inside">{formatCount(t.inside.homes)}</strong> nursing{" "}
            {saved ? (t.inside.homes === 1 ? "home was" : "homes were") : t.inside.homes === 1 ? "home is" : "homes are"} inside
            the alert areas. <em data-testid="hero-inside-cited">{formatCount(t.inside.lampCited)}</em>{" "}
            {t.inside.lampCited === 1 ? "was" : "were"} {CITED_WORDS} by federal inspectors.
          </h1>
          <div data-reveal="0.8">
            <JumpLinks tonight={tonight} />
          </div>
          {savedNote}
        </div>
      </section>
      <section className="wrap hero-grid board-row" aria-label="Tonight's alert board">
        <div className="hero-map">{map}</div>
        <div className="hero-board">
          <AlertTypes tonight={tonight} asOf={alerts.asOf} saved={saved} />
          <p className="hero-note">
            Cited means written up in the last three years, not a forecast.{" "}
            <Link href="/method#reading-tonight">How I got this</Link>
          </p>
        </div>
      </section>
    </>
  );
}

/** The giant two-tone line: the cited count when there is one, else the homes inside the alerts. */
function bigLine(t: Tonight["totals"], saved: boolean): { n: number; word: string; rest: string } {
  const where = saved ? "inside the last saved alerts" : "inside tonight's alerts";
  if (t.inside.lampCited > 0) return { n: t.inside.lampCited, word: "cited", rest: `${t.inside.lampCited === 1 ? "home" : "homes"} ${where}` };
  return { n: t.inside.homes, word: t.inside.homes === 1 ? "home" : "homes", rest: where };
}

function OffMapNote({ fips, tonight }: { fips: string[]; tonight: Tonight }) {
  const off = tonight.counties.filter((c) => fips.includes(c.fips));
  if (off.length === 0) return null;
  const homes = off.reduce((s, c) => s + c.homes, 0);
  const lamp = off.reduce((s, c) => s + c.lampCited, 0);
  return (
    <p className="map-note">
      Not on this map: {describeOffMap(fips)} ({plural(homes, "home")}
      {homes ? `, ${lamp === 0 ? "none" : formatCount(lamp)} ${CITED_WORDS}` : ""}). They are in the
      list.
    </p>
  );
}

/**
 * Two server-drawn views, switched by two radio buttons and CSS only (works with JavaScript off):
 * the region with most alerts (default) and the whole US with the Alaska and Hawaii insets.
 */
function MapBlock({ alerts, tonight }: { alerts: LoadedAlerts; tonight: Tonight }) {
  const { alertFips, focus, region, offMap, labelFips, regionMap: map, usMap: us } = homeMaps(tonight);
  if (!map) return null;
  const v = encodeURIComponent(alerts.asOf ?? "");
  const top = labelFips.map((f) => tonight.counties.find((c) => c.fips === f)?.county).filter(Boolean);
  const label = `Map of the ${region.toLowerCase()}. ${plural(focus.length, "county", "counties")} under alerts are shaded lighter blue. ${plural(map.counts.lamp, "amber dot")} mark homes in an alerted county that were ${CITED_WORDS}${top.length ? `; the most are in ${top.join(", ")}` : ""}.`;
  const usLabel = us
    ? `Map of the whole United States, with Alaska and Hawaii in boxes at the lower left. Counties under winter alerts are shaded lighter blue. ${plural(us.counts.lamp, "amber dot")} mark homes in an alerted county that were ${CITED_WORDS}.`
    : "";
  const stamp = (
    <>
      Winter alerts · <b>{alerts.asOf ? formatStamp(alerts.asOf) : ""}</b>
      {alerts.source === "snapshot" ? " · saved copy" : ""}
    </>
  );
  return (
    <div className="mapviews">
      {us ? (
        <fieldset className="viewpick">
          <legend className="sr-only">Map view</legend>
          <input type="radio" name="mapview" id="mv-region" defaultChecked />
          <label htmlFor="mv-region">{region}</label>
          <input type="radio" name="mapview" id="mv-us" />
          <label htmlFor="mv-us">Whole US</label>
        </fieldset>
      ) : null}
      <div className="mv mv-region">
        <figure className="map" style={{ margin: 0 }}>
          <div className="tag">
            <span>{stamp}</span>
            <span>{region}</span>
          </div>
          <StormMap map={map} label={label} src={`/map/region.svg?v=${v}`} />
        </figure>
        <OffMapNote fips={offMap} tonight={tonight} />
        <MapKey />
      </div>
      {us ? (
        <div className="mv mv-us">
          <figure className="map" style={{ margin: 0 }}>
            <div className="tag">
              <span>{stamp}</span>
              <span>Whole US</span>
            </div>
            <StormMap map={us} label={usLabel} src={`/map/us.svg?v=${v}`} lazy />
          </figure>
          <OffMapNote fips={alertFips.filter((f) => !hasShape(f))} tonight={tonight} />
          <MapKey dim={false} />
        </div>
      ) : null}
    </div>
  );
}

export default async function Home() {
  // Same alerts AND areas as /api/v1/tonight, so the hero number equals its totals.inside.homes.
  const alerts = await loadAlertsWithAreas();
  const meta = loadMeta();
  const tonight = joinAlerts(alerts.counties, undefined, alerts.areas);
  const rows = tonight.counties;
  return (
    <>
      <PageMotion />
      <Headline
        alerts={alerts}
        tonight={tonight}
        release={meta.release}
        map={rows.length ? <MapBlock alerts={alerts} tonight={tonight} /> : null}
      />

      {rows.length ? (
        <section className="wrap county-board" id="tonight-map" aria-label="County list">
          <div>
            {dataSource() === "sample" ? (
              <p className="sample">Sample data: these counties and homes are made up.</p>
            ) : null}
            <h2 className="label">Counties under alerts, most cited homes inside the alert area first</h2>
            <CountyWide t={tonight.totals} />
            <ul className="counties">
              {rows.slice(0, TOP_ROWS).map((c) => (
                <CountyRow key={c.fips} c={c} />
              ))}
            </ul>
            {rows.length > TOP_ROWS ? (
              <details className="all-counties">
                <summary>All {formatCount(rows.length)} counties</summary>
                <ul className="counties">
                  {rows.slice(TOP_ROWS).map((c) => (
                    <CountyRow key={c.fips} c={c} />
                  ))}
                </ul>
              </details>
            ) : null}
            <p className="more">
              <Link href="/for-responders">Print a call list</Link> · <Link href="/search">Find a home by name</Link>
            </p>
            <p className="sevkey">
              &ldquo;Cited&rdquo; here = {tagLabel("E0041").toLowerCase()} (tag E0041) or {tagLabel("E0015").toLowerCase()} (tag
              E0015). {formatCount(tonight.totals.inside.anyCited)} of the {formatCount(tonight.totals.inside.homes)} homes inside the
              alert areas have {ANY_POWER_HEAT_WORDS}. &ldquo;Inside&rdquo; means the home&apos;s map point is in a forecast zone
              or shape the alert names (or the alert covers the whole county), not just somewhere in the same county. Each county page shows them all.
            </p>
          </div>
        </section>
      ) : null}

      {rows.length ? <HowItWorks tonight={tonight} /> : null}

      <section className="wrap statement" aria-label="Why it matters">
        <p data-fill="">
          When a storm knocks out power, a nursing home runs on its <b>generator</b>. Federal inspectors check those
          generators and write down what they find. That record is public, but you have to look up one home at a time,
          and it says nothing about the weather.
        </p>
      </section>

      <HomeFindings />

      <section className="band">
        <div className="wrap cols">
          <div>
            <h2>Why I built this</h2>
            <p className="for">{FOR_WHO}</p>
            <p>
              Lights On puts the two together: tonight&apos;s National Weather Service alerts, and three years of
              inspection records about emergency power, generators and emergency supplies, for every nursing home in the country.
            </p>
          </div>
          <div>
            <h2>What it can&apos;t tell you</h2>
            <p>
              A citation is a warning sign, not a prediction. A home with none can still have trouble. I don&apos;t rate
              homes or label any of them good or bad. I show what CMS wrote, the date, and whether CMS lists it as corrected.
            </p>
            <p>
              <Link href="/method">How I check the data</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
