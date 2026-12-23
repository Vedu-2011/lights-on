import Link from "next/link";
import { connection } from "next/server";
import { PageStamp } from "@/components/live/LiveAlerts";
import { HomeFindings } from "@/components/ui/HomeFindings";
import { MapKey, StormMap } from "@/components/ui/StormMap";
import { Closing } from "@/components/home/Closing";
import { Hero } from "@/components/home/Hero";
import { callRows, citedInside, proofRecord, spotOn } from "@/components/home/proof";
import { Say } from "@/components/home/Say";
import { Scene } from "@/components/home/Scene";
import { Tiles } from "@/components/home/Tiles";
import { HomeMotion, INTRO_WAIT_SCRIPT } from "@/components/motion/HomeMotion";
import { LineStage } from "@/components/motion/LineStage";
import { loadAlertsWithAreas } from "@/app/api/v1/_lib/alerts";
import {
  dataSource,
  formatCount,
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
import { describeOffMap, hasShape, homeMaps } from "@/lib/ui/map";
import "./home.css";

const TOP_ROWS = 8;
/** Homes shown on the call list panel of the three-step scene. */
const CALL_ROWS = 5;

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

/** The map for the three-step scene and the county it zooms into: the first on the list whose name isn't crowded by the others'. */
function sceneData(tonight: Tonight) {
  const { alertFips, region, regionMap: map } = homeMaps(tonight);
  if (!map) return null;
  const spots = tonight.counties.slice(0, TOP_ROWS).flatMap((county) => {
    const spot = spotOn(map, alertFips, county.fips);
    return spot ? [{ county, spot }] : [];
  });
  const near = spots.find((a) => spots.every((b) => a === b || Math.hypot(a.spot.x - b.spot.x, a.spot.y - b.spot.y) > 12)) ?? spots[0];
  return near ? { map, region: region.toLowerCase(), near } : null;
}

/** The page waits for the alerts and arrives whole, so it reads fine with JavaScript off. */
export const instant = false;

/**
 * All live alerts, so it is made per request and never saved: saving it cost about 214 ISR write units every
 * 5 minutes. The alerts themselves are still remembered for a minute or more in memory (app/api/v1/_lib/alerts.ts).
 */
export default async function Home() {
  await connection();
  // Same alerts AND areas as /api/v1/tonight, so the hero number equals its totals.inside.homes.
  const alerts = await loadAlertsWithAreas();
  const meta = loadMeta();
  const tonight = joinAlerts(alerts.counties, undefined, alerts.areas);
  const rows = tonight.counties;
  const cited = citedInside(tonight, alerts.areas);
  const proof = proofRecord(cited);
  const story = sceneData(tonight);
  const calls = callRows(cited, CALL_ROWS);
  return (
    <div className="hm-home">
      <PageStamp source={alerts.source} asOf={alerts.asOf} counties={alerts.counties.length} />
      <script dangerouslySetInnerHTML={{ __html: INTRO_WAIT_SCRIPT }} />
      <div className="hm-sheet" aria-hidden="true">Lights On</div>
      <Hero alerts={alerts} tonight={tonight} release={meta.release} />
      {rows.length ? <Say alerts={alerts} tonight={tonight} release={meta.release} proof={proof} /> : null}
      {story && calls.length ? <Scene alerts={alerts} tonight={tonight} {...story} rows={calls} /> : null}

      {rows.length ? (
        <section className="hm-tonight" id="tonight-map" aria-label="Map and county list">
        <div className="wrap">
          <h2>Counties under alerts, most cited homes inside the alert area first</h2>
        </div>
        <div className="wrap split">
          <MapBlock alerts={alerts} tonight={tonight} />
          <div>
            {dataSource() === "sample" ? (
              <p className="sample">Sample data: these counties and homes are made up.</p>
            ) : null}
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
        </div>
        </section>
      ) : null}

      <Tiles />
      <HomeFindings />

      <section className="band">
        <div className="wrap cols">
          <div>
            <h2>Why I built this</h2>
            <p>
              When a storm knocks out power, a nursing home runs on its generator. Federal inspectors check those
              generators and write down what they find. That record is public, but you have to look up one home at a
              time, and it says nothing about the weather.
            </p>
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
      <Closing />
      <LineStage />
      <HomeMotion />
    </div>
  );
}
