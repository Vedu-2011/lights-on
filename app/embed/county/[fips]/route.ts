import { loadAlerts } from "@/lib/data/cached";
import { countySummary, dataSource, formatStamp, isKnownPlace } from "@/lib/data";
import { parseTheme, renderEmbedCard, renderEmbedNotFound, type EmbedCardData } from "@/components/embed/card";

const FIPS = /^\d{5}$/;

/** Anyone may put this page in an iframe. No cookies are set and nothing here reads one. It has no scripts, so none may run. */
const HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors *",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
} as const;

type Ctx = { params: Promise<{ fips: string }> };

function respond(html: string, status: number, cache: string) {
  return new Response(html, { status, headers: { ...HEADERS, "Cache-Control": cache } });
}

export async function GET(request: Request, { params }: Ctx) {
  const theme = parseTheme(new URL(request.url).searchParams.get("theme"));
  const { fips } = await params;
  if (!FIPS.test(fips)) return respond(renderEmbedNotFound(theme), 404, "public, max-age=3600");

  const alerts = await loadAlerts();
  const alert = alerts.counties.find((c) => c.fips === fips) ?? null;
  const c = countySummary(fips, alert);
  if (c.homes.length === 0 && !alert && !isKnownPlace(fips)) {
    return respond(renderEmbedNotFound(theme), 404, "public, max-age=3600");
  }

  const saved = alerts.source === "snapshot";
  const noAlertText =
    alerts.source === "live" || alerts.source === "sample"
      ? "No winter alert here right now."
      : saved
        ? `No winter alert here in the last saved NWS copy${alerts.asOf ? ` (${formatStamp(alerts.asOf)})` : ""}. The live feed did not answer, so this may have changed.`
        : "The NWS alert feed is not answering right now, so I can't say if there is an alert here.";

  const data: EmbedCardData = {
    fips,
    countyFull: c.countyFull,
    stateName: c.stateName,
    homeCount: c.homes.length,
    citedCount: c.lampCited,
    alertHeadline: alert?.headline ?? null,
    alertUntil: alert ? formatStamp(alert.expires) : null,
    otherEvents: alert ? alert.events.filter((e) => e !== alert.headline) : [],
    savedAt: alert && saved && alerts.asOf ? formatStamp(alerts.asOf) : null,
    feedAnswered: alerts.source !== "none" || alert !== null,
    noAlertText,
    sample: dataSource() === "sample",
  };
  return respond(renderEmbedCard(data, theme), 200, "public, s-maxage=300, stale-while-revalidate=600");
}
