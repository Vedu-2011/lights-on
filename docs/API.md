# Lights On — public API v1 (hs4, Dec 17, 2026)

Free, read-only JSON. No key. Open CORS (`Access-Control-Allow-Origin: *`). Human docs page: `/developers`.
Code: `app/api/v1/` (routes), `app/api/v1/_lib/` (schemas, builders, HTTP helpers). Tests: `tests/api/v1.test.ts`.

| Endpoint | Returns | Cache-Control |
|---|---|---|
| `GET /api/v1/tonight` | Counties under a winter alert now: alert, homes, `cited`, `anyPowerHeat`, residents. Sorted cited → any → homes. | `public, max-age=60, s-maxage=300, stale-while-revalidate=120` |
| `GET /api/v1/county/{fips}` | Every home in the county in call order (priority groups 1–5, then uncited) with plain reason, tags, public business phone or null; county alert or null. | same |
| `GET /api/v1/home/{ccn}` | The home, its county + alert, each power/heat citation with CMS status and plain correction words. | same |
| `GET /api/v1/storm/{id}` | `uri-2021` / `elliott-2022` / `jan-2024-cold`: counties the saved storm covered, joined to today's CMS file. Same shape as tonight + `storm`. | `public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800` |
| `OPTIONS` on each | 204 CORS preflight | — |

Every 200 body has:
- `data.cms` `{ release, from, through }` (real mode: public-data/meta.json only, nulls if missing or broken; sample mode: sample/meta.json), `data.alerts` `{ source: live|snapshot|sample|none|storm, asOf }`, `data.sample` (true = made-up sample data).
- `words.cited` / `words.anyPowerHeat` — the two counts in words (planner decision 1). `cited` = E0041 or E0015 only.
- `data.zones` `{ source, effective }` — the NWS forecast-zone shapes used to place each home (z_16ap26, effective 2026-04-16).

Inside the warning area vs same county (round 7, hs4). Most winter alerts cover only some forecast zones of a county
(for example the Cascades, not Seattle). So besides the county counts (unchanged), the API says which homes are really inside:
- Home rows (`county`, `home`): `inside` = `"yes"` | `"county-only"` | `null` (county has no alert now), and `insideBy`:
  - `alert-shape` — NWS sent the alert's own polygon; the home's CMS lat/lon was tested against it.
  - `forecast-zone` — the alert names forecast zones; the home's zone (from its CMS lat/lon, lib/geo/home-zones.json) is or isn't one of them.
  - `whole-county` — the alert is issued by county, or the county has no finer code: all of it counts.
  - `county-rule` — we couldn't test (no area data: snapshot without areas, sample, storm replays; or the home couldn't be
    placed in a zone): the old county rule stands, so `inside` stays `"yes"`.
- County rows and totals (`tonight`, `storm`, `county`): `inside` `{ homes, cited, anyPowerHeat }` for homes inside, and
  `countyOnly` = homes in the county but outside the alert's zones/shape. `homes`/`cited`/`anyPowerHeat` keep counting the whole county.
- `/api/alerts` (the raw county feed) now also returns `areas`: county FIPS → `{ whole, zones, polygons }` for pages to use with
  `insideFor()` in lib/geo/inside.ts — server-side only (it loads the 258 KB home-zones.json; never import it in a client component).
- Known gap: `/api/v1` keeps its own 5-minute alerts cache (`loadAlertsWithAreas`), separate from the pages' `loadAlerts()`, so
  for a few minutes the two can show different `asOf` times. Fix later by having lib/data/cached use the same loader (hs1 file).

Errors (never cached, CORS open): `{ "error": { "code": "bad_request" | "not_found" | "server_error", "message": "…" } }`
- 400: id fails its Zod pattern (fips 5 digits; ccn 6 letters/digits, upper-cased; storm `[a-z0-9-]{1,40}`).
- 404: county not a known place and no homes; CCN not in the CMS file; no saved storm file.
- 500: anything else; the real error is logged on the server only.

Rules the API follows:
- Every 200 body is parsed by its Zod schema (`_lib/schemas.ts`) before it is sent, so the docs and the wire can't drift.
- Labels from `lib/data/tags.ts`, reasons from `lib/data/cited.ts` `groupReason`, correction words from `lib/ui/status.ts`
  `correctionLine` — the same words the pages use. Names via `homeName` (title case).
- Phones: `phoneFor` (home's own CMS business phone, 10 digits) as `{ digits, display }` or null. No personal data.
- Each handler calls `connection()` so it runs at request time (cacheComponents is on); tonight's alerts still come from
  a 5-minute `"use cache"` loader (`_lib/alerts.ts` `loadAlertsWithAreas()`: the same live-then-snapshot order as
  `loadAlerts()`, plus the alert areas from the same NWS fetch).
- Freshness: CDN 5 min + 2 min stale, on top of the 5-minute alerts cache → usually a few minutes, at most ~15. `asOf` is exact.
- No paging. Largest county: Los Angeles (06037), 369 homes.
