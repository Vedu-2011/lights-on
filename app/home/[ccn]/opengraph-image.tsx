import { citationsFor, formatDay, homeByCcn, homeName, loadMeta, place, rankHome, titleCase } from "@/lib/data";
import { OG_SIZE, OG_TYPE, shareImage } from "@/lib/ui/og-card";
import { homeShare } from "@/lib/ui/share";

export const alt = "Lights On home card: this nursing home's federal citations for emergency power, generators and emergency supplies";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

const CCN = /^[0-9A-Za-z]{6}$/;

export default async function Image({ params }: { params: Promise<{ ccn: string }> }) {
  const { ccn } = await params;
  const home = CCN.test(ccn) ? homeByCcn(ccn) : null;
  if (!home) return shareImage({ kicker: "Lights On", sentence: "Nursing home not found.", foot: "" });
  const cites = citationsFor(home);
  const p = place(home.countyFips);
  const release = loadMeta().release;
  return shareImage(
    homeShare(
      { name: homeName(home.name), place: `${titleCase(home.city)}, ${p.countyFull}, ${p.stateCode}`, citations: cites.length, reason: rankHome(home, cites).reason },
      release ? formatDay(release) : null,
    ),
  );
}
