import { peakIndex } from "@/components/storm/peak";
import { STORM_IDS, isStormId, loadReplay } from "@/components/storm/replay";
import { OG_SIZE, OG_TYPE, shareImage } from "@/lib/ui/og-card";
import { stormShare } from "@/lib/ui/share";

export const alt = "Lights On storm replay card: nursing homes under the storm's warnings at its peak";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const generateStaticParams = () => STORM_IDS.map((id) => ({ id }));

const TITLES: Record<string, string> = { "uri-2021": "Winter Storm Uri, Feb 2021", "elliott-2022": "Winter Storm Elliott, Dec 2022" };

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isStormId(id)) return shareImage({ kicker: "Lights On", sentence: "Storm replay not found.", foot: "" });
  const replay = await loadReplay(id);
  const title = TITLES[id] ?? "Storm replay";
  const texas = id === "uri-2021";
  const f = replay ? replay.frames[peakIndex(replay.frames, texas)] : undefined;
  if (!f) return shareImage({ kicker: title, sentence: "This storm replay is not loaded yet.", foot: "" });
  const tally = texas ? f.texasWarn : f;
  return shareImage(stormShare({ title, peakLabel: f.label, counties: tally.counties, homes: tally.homes, cited: tally.citedHomes, texas }));
}
