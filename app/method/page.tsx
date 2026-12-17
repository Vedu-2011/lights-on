import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/method/method.module.css";

export const metadata: Metadata = {
  title: "How this works — Lights On",
  description: "Where the alerts and nursing home data come from, what the tags mean, and what this site cannot tell you.",
};

const cms = (id: string) => `https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/${id}`;

const TAGS: [string, string, string][] = [
  ["E0041", "Put emergency and standby power systems in place.", "1,073 citations · 961 homes"],
  ["E0015", "Plan for the basic needs of staff and patients during an emergency.", "957 · 833 homes"],
  ["K0918", "Have a generator or another power source that can supply service within 10 seconds.", "7,798 · 5,998 homes"],
  ["K0911", "Meet the rules for installing and maintaining electrical systems.", "953 · 880 homes"],
  ["K0916", "Have a battery-powered remote alarm panel where operating staff can reach it.", "530 · 513 homes"],
];

export default function Page() {
  return (
    <div className="wrap">
    <article className={styles.page}>
      <h1 className={styles.title}>How this works</h1>
      <p className={styles.lede}>
        Two public lists, side by side: counties under a winter alert, and nursing homes that CMS lists as cited for emergency
        power or heat problems. This page says where each one comes from and what it cannot tell you.
      </p>

      <h2 className={styles.h2}>Where the data comes from</h2>
      <ul>
        <li>
          <b>Winter alerts:</b> the <a href="https://www.weather.gov/documentation/services-web-alerts">National Weather Service alerts service</a>.
          Checked Dec 17, 2026 at 12:48 PM PST, it listed 91 counties. If the service is down we show the last saved copy and its time.
        </li>
        <li>
          <b>Nursing homes:</b> CMS Provider Information (<a href={cms("4pq5-n9py")}>4pq5-n9py</a>, 14,681 homes).
        </li>
        <li>
          <b>Fire safety citations:</b> <a href={cms("ifjz-ge4w")}>ifjz-ge4w</a> (200,112 rows). <b>Health citations:</b>{" "}
          <a href={cms("r5ix-sfxw")}>r5ix-sfxw</a> (418,221 rows).
        </li>
        <li>
          All three are the November 2026 data, released Dec 2, 2026. CMS plans its next update Jan 27, 2027.{" "}
          <a href="https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf">CMS data dictionary</a>.
        </li>
        <li>
          <b>Counties:</b> the <a href="https://doi.org/10.60592/rpkm-8m05">FY2026 SSA–FIPS crosswalk</a> and the{" "}
          <a href="https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt">Census 2020 county file</a>. All 14,681 homes
          matched a county.
        </li>
        <li>
          <b>Storm replays:</b> the <a href="https://mesonet.agron.iastate.edu/request/gis/watchwarn.phtml">Iowa Environmental Mesonet warning archive</a>{" "}
          and <a href="https://github.com/topojson/us-atlas">US Atlas county shapes</a>.
        </li>
      </ul>

      <h2 className={styles.h2}>The three-year window</h2>
      <p>
        We count citations from surveys dated Dec 2, 2023 through Dec 2, 2026. Older rows (5,308) are left out. A home is counted
        once, even if it has several citations, using its CMS Certification Number.
      </p>

      <h2 className={styles.h2}>The tags, in plain words</h2>
      <ul className={styles.tags}>
        {TAGS.map(([code, words, count]) => (
          <li key={code}>
            <span className={styles.code}>{code}</span>
            {words} <span className={styles.muted}>({count})</span>
          </li>
        ))}
      </ul>
      <p>
        We also watch tag F0584, but only when CMS&rsquo;s own text mentions heat, heaters or temperature. In this release none
        of its 9,059 rows did, so it adds nothing today. All together, <span className={styles.num}>6,919</span> homes had at least one
        of these in the window.
      </p>

      <h2 className={styles.h2}>Which homes come first</h2>
      <p>Each home goes in the first group it fits. The order is a reading order, not a score.</p>
      <ol className={styles.steps}>
        <li>E0041 or E0015 with no correction date listed (6 homes)</li>
        <li>The same tag in two or more inspection cycles (1,719)</li>
        <li>CMS scope and severity code G through L (5)</li>
        <li>E0041 or E0015 with a correction date listed (1,060)</li>
        <li>Other qualifying citations (4,129, all K tags)</li>
      </ol>
      <p>
        Homes with no qualifying citation (7,762) come last. Inside a group, homes with more residents per day come first.
      </p>

      <h2 className={styles.h2}>What this cannot tell you</h2>
      <div className={styles.band}>
        <ul>
          <li>A citation is a warning sign, not a prediction. It does not say what will happen in a storm.</li>
          <li>No correction date listed does not prove a problem is still open. It means CMS shows no date.</li>
          <li>CMS updates about every two months. A home may have changed things since.</li>
          <li>
            Alerts come by forecast zone and county. We keep only whole-county alerts, so a county can be only partly covered.
          </li>
          <li>
            Storm replays put today&rsquo;s citations on old alert areas. They are not what anyone knew in 2021 or 2022. Connecticut
            and Alaska are undercounted when matched by county code, because those county codes changed.
          </li>
        </ul>
      </div>

      <h2 className={styles.h2}>Check it yourself in 5 minutes</h2>
      <ol className={styles.steps}>
        <li>Pick a home on this site. Note its name, state and CMS number.</li>
        <li>Search the same home on <a href="https://www.medicare.gov/care-compare/">Medicare Care Compare</a>.</li>
        <li>Open its inspection history and find the survey date we show.</li>
        <li>Or open the <a href="https://data.cms.gov/provider-data/dataset/ifjz-ge4w">CMS fire safety dataset page</a>, filter it by the CMS number, and compare the survey dates.</li>
      </ol>
      <p className={styles.muted}>
        Not affiliated with CMS or the National Weather Service. See <Link href="/">the home page</Link> for tonight&rsquo;s alerts.
      </p>
    </article>
    </div>
  );
}
