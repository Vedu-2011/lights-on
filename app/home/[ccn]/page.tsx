import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { TonightForecast } from "@/components/forecast/TonightForecast";
import { PastStorms } from "@/components/home/PastStorms";
import { HomeAlert } from "@/components/live/LiveAlerts";
import {
  citationsFor,
  dataSource,
  formatCount,
  formatDay,
  groupByInspection,
  homeByCcn,
  place,
  plural,
  SEVERITY,
  formatPhone,
  groupReason,
  homeName,
  phoneFor,
  tagInfo,
  telHref,
  titleCase,
  collapseSpaces,
} from "@/lib/data";
import type { Citation, Home } from "@/lib/schema";
import { correctionLine } from "@/lib/ui/status";
import { pageMeta } from "@/lib/ui/page-meta";

type Props = { params: Promise<{ ccn: string }> };

const CCN = /^[0-9A-Za-z]{6}$/;

const CARE_COMPARE = "https://www.medicare.gov/care-compare";

/** Medicare Care Compare profile for one home. Checked with 3 real homes on Dec 17, 2026. */
function careCompareUrl(home: Home): string {
  return `${CARE_COMPARE}/details/nursing-home/${encodeURIComponent(home.ccn)}?state=${home.state}`;
}

/** Care Compare's fire safety + emergency preparedness inspections page, where the E and K citations are listed. */
function careCompareFireUrl(home: Home): string {
  return `${CARE_COMPARE}/inspections/nursing-home/${encodeURIComponent(home.ccn)}/fire?state=${home.state}`;
}

export async function generateMetadata({ params }: Props) {
  const { ccn } = await params;
  const home = CCN.test(ccn) ? homeByCcn(ccn) : null;
  if (!home) return { title: "Home not found — Lights On" };
  const name = homeName(home.name);
  return pageMeta({
    title: `${name} — Lights On`,
    description: `${name}: emergency power and supply citations in CMS inspection data, and winter alerts in its county.`,
    path: `/home/${home.ccn}`,
    ownImage: true,
  });
}

function CiteItem({ c, showMeaning }: { c: Citation; showMeaning: boolean }) {
  const info = tagInfo(c.tag);
  const fix = correctionLine(c);
  return (
    <li className={info.countsInHeadline ? "cite" : "cite k"}>
      <div className="code">
        {c.tag} <span>· {info.label}</span>
      </div>
      <p className="rule-label">The rule CMS cited</p>
      <blockquote>“{c.description}”</blockquote>
      <div className="when">
        Cited {formatDay(c.date)} · {[c.standard ? "standard inspection" : null, c.complaint ? "complaint inspection" : null].filter(Boolean).join(" and ") || "inspection"} · severity {c.scopeSeverity}
      </div>
      <div className={`fix ${fix.kind}`}>{fix.text}</div>
      {showMeaning && info.about ? (
        <p className="means">
          <b>What this rule is about:</b> {info.about}
        </p>
      ) : null}
    </li>
  );
}

function Citations({ cites }: { cites: Citation[] }) {
  if (cites.length === 0) {
    return (
      <p className="sevkey">
        No citations about emergency power, generators, wiring or emergency supply plans in the last 3 years. That is good news, but it is not a
        promise: inspectors only see what is there on inspection day.
      </p>
    );
  }
  const groups = groupByInspection(cites);
  const seen = new Set<string>();
  const letters = [...new Set(cites.map((c) => c.scopeSeverity))].filter((l) => SEVERITY[l]).sort();
  return (
    <>
      <p className="sevkey">
        {plural(cites.length, "citation")} about emergency power, generators, wiring and emergency plans in the last 3 years, at {plural(groups.length, "inspection")}.
      </p>
      {groups.map((g) => (
        <div key={g.date}>
          <p className="year">Inspection of {formatDay(g.date)}</p>
          <ul className="cites">
            {g.items.map((c, i) => {
              const first = !seen.has(c.tag);
              seen.add(c.tag);
              return <CiteItem key={`${c.tag}-${i}`} c={c} showMeaning={first} />;
            })}
          </ul>
        </div>
      ))}
      {letters.length ? (
        <p className="sevkey" style={{ marginTop: 24 }}>
          Severity letters are CMS&apos;s. {letters.map((l) => `${l} = ${SEVERITY[l]}.`).join(" ")}
        </p>
      ) : null}
    </>
  );
}

async function HomePage({ params }: Props) {
  const { ccn } = await params;
  const home = CCN.test(ccn) ? homeByCcn(ccn) : null;
  if (!home) notFound();
  const p = place(home.countyFips);
  const cites = citationsFor(home);
  const phone = phoneFor(home);
  const tel = telHref(phone);
  const street = collapseSpaces(home.address);
  const facts = [
    `${street ? `${titleCase(street)}, ` : ""}${titleCase(home.city)}, ${p.stateName}`,
    home.beds != null ? plural(home.beds, "bed") : null,
    home.residents != null ? `about ${formatCount(Math.round(home.residents))} residents on an average day` : null,
    `CMS number ${home.ccn}`,
  ].filter(Boolean);

  return (
    <>
      <section className="title">
        <div className="wrap">
          <p className="crumb">
            <Link href="/">Tonight</Link> / <Link href={`/county/${home.countyFips}`}>{p.countyFull}, {p.stateCode}</Link>
          </p>
          <HomeAlert fips={home.countyFips} />
          <h1>{homeName(home.name)}</h1>
          <p className="sub">{facts.join(" · ")}</p>
          <p className="why-line">
            <b>Call list order:</b> {groupReason(home, cites)}
          </p>
          {tel ? (
            <p className="go">
              <a className="btn" href={tel}>
                Call the home: {formatPhone(phone)}
              </a>
            </p>
          ) : null}
          <TonightForecast ccn={home.ccn} showColdest className="mt-4" />
          {dataSource() === "sample" ? (
            <p className="sample" style={{ marginTop: 16 }}>
              Sample data: this home is made up.
            </p>
          ) : null}
        </div>
      </section>

      <section className="wrap split home">
        <div id="cites">
          <p className="label">What inspectors cited, newest first</p>
          <Citations cites={cites} />
        </div>
        <aside>
          <div className="ask">
            <h2 style={{ marginBottom: 12 }}>If you&apos;re calling before the storm</h2>
            <ol>
              <li>Is your generator tested and fueled?</li>
              <li>Does it run the heat, or only the lights?</li>
              <li>How many hours of fuel do you have on site?</li>
              <li>Who do families call if the power goes out?</li>
            </ol>
          </div>
          <div style={{ padding: "24px 0" }}>
            <p className="label">Check it yourself</p>
            <p style={{ fontSize: 16 }}>
              Every citation here comes from the CMS file. Medicare Care Compare shows the same home&apos;s{" "}
              <a href={careCompareFireUrl(home)}>fire safety and emergency preparedness inspections</a> and its{" "}
              <a href={careCompareUrl(home)}>full profile</a>.
            </p>
            <div className="actions">
              <Link className="btn ghost" href={`/for-responders?county=${home.countyFips}`}>
                Call list for this county
              </Link>
            </div>
          </div>
        </aside>
      </section>
      <PastStorms home={home} />
    </>
  );
}

/** The page waits for its (in-memory) data and arrives whole, so it reads fine with JavaScript off. */
export const instant = false;

/**
 * Made fresh for each visit and never saved: 14,000+ homes times ~45 write units each would not fit in Vercel's ISR
 * allowance. The data is already in memory, so making the page takes about 0.1 s.
 */
export default async function Page(props: Props) {
  await connection();
  return <HomePage {...props} />;
}
