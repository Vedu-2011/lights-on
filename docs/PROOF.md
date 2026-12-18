# Lights On proof

## Live alerts

The refreshed Dec 17, 2026 NWS snapshot contains **94 counties** as of **22:03:40 UTC (2:03:40 PM PST)**. The refresh used the active-alerts endpoint with the LightsOn User-Agent, and a check run at refresh time found no winter alerts skipped. (The earlier 1:13 PM refresh also had 94 counties.) The zone table below was measured on that earlier 1:13 PM feed. The route gives the saved time during an outage. It keeps whole-county SAME codes, orders warnings before watches and advisories, and reports the latest expiry among the county's listed events.

**One bad alert no longer ruins the feed.** A winter alert with a missing or unreadable expiry, or with no usable place code, is dropped. A feature that is not an alert at all is dropped too. The response carries `skipped`, the number dropped (live responses only; the saved snapshot does not carry it). Expired and cancelled alerts are ignored without being counted. A response that is not an alert collection at all still falls back to the saved snapshot. Tests cover missing expires, missing SAME, zone-only alerts, and duplicate counties. Other weather (for example a Red Flag Warning) is not counted.

**Zone alerts.** Winter alerts are issued by forecast zone. Each alert lists SAME county codes, which NWS fills in from its zones, and UGC codes, which are the zones themselves. When an alert has no SAME county codes, its UGC codes are read instead: a county code (`NMC031`) becomes a county, and a zone code (`NMZ201`) becomes every county it covers, using the [NWS zone and county correlation file](https://www.weather.gov/gis/ZoneCounty) (bp16ap26.dbx, 4,080 zones, SHA-256 69d3472d4d57…). The file is dated Apr 16, 2026, so SAME is preferred whenever it is present.

| Same 47 winter alerts, Dec 17, 2026 1:13 PM PST | Counties |
| --- | ---: |
| Counting only UGC county codes (alerts issued by county) | 0 |
| SAME codes (what the app used before) | 94 |
| UGC zones through the correlation file (new) | 94 |
| Zones with SAME codes removed, through the app's parser | 94, identical list |

Every current winter alert is zone-based, so reading county codes alone finds nothing. The zone path finds the same 94 counties as SAME (2:03 PM PST feed, Dec 17, 2026), which means it adds none right now. It is a check on SAME and a fallback for alerts where SAME is missing. Checked by `tests/api/nws.test.ts` against a saved copy of that feed.

Source [NWS alerts service](https://www.weather.gov/documentation/services-web-alerts).

## Health check

`GET /api/health` tells the demo and the method page what the site is running on right now: where the alerts came from (`live` or the saved `snapshot`), their time (`asOf`) and age in minutes, how many counties are under a winter alert, and the CMS release date, survey window and home counts. `status` is `ok` only when alerts are live and the CMS files loaded, and `degraded` otherwise. It reads the same alerts the pages show, and it never returns an error code: a missing piece shows up as `null` or `none`. Pinned by `tests/api/health.test.ts`.

## Inside the warning area, not just the same county (round 7, hs4)

Until now a home counted as "inside" when its county had a winter alert. But winter alerts are issued by **forecast zone**,
and a big county can have several zones: King County, WA has the Seattle lowlands and the Cascades. An alert for the Cascades
used to put all 47 King County homes "inside". Now each home's CMS lat/lon is placed in an NWS public forecast zone, and a home is
`inside: "yes"` only if its zone is one the alert names (or the alert's own polygon covers it, or the alert covers the whole county).
Otherwise it is `"county-only"`: same county, outside the warning area.

**Zone shapes.** [NWS Public Forecast Zones](https://www.weather.gov/gis/PublicZones), `z_16ap26.zip` (effective Apr 16, 2026,
the same date as the correlation file above; SHA-256 010dc5eab64b…; 4,157 zones). `lib/geo/build-home-zones.ts` reads the
shapefile with no map library (even-odd point-in-polygon, holes count as outside) and writes `lib/geo/home-zones.json`:
14,327 of 14,681 real homes placed. Left on the county rule (never guessed): 4 homes outside every zone and 350 whose point
falls in a zone NWS ties to a different county than the CMS county (CMS point and CMS county disagree). (The build log says 355:
that count also includes the 5 made-up sample homes, whose made-up counties match no zone.)

| Tonight: 46 winter alerts, NWS feed of Dec 18, 2026 03:03:44 UTC (7:03 PM PST Dec 17) | County rule (before) | Inside the zones (now) | Moved to "county only" |
| --- | ---: | ---: | ---: |
| Homes in alerted counties (99 counties, 7:03 PM PST feed) | 525 | 104 | **421** |
| Cited (E0041 or E0015) | 138 | 10 | **128** |
| Any power or heat citation (including generator tests) | 386 | 69 | **317** |

How each of the 525 was decided: 524 by forecast zone (421 of them outside), 1 by the county rule (home could not be placed), 0 by alert shape
(none of tonight's winter alerts carried a polygon), 0 whole-county. 71 of the 99 counties have at least one county-only home.
Biggest moves: King County, WA 47 of 47 (alert is for the Cascades zones WAZ302/WAZ303), Alameda County, CA 64 of 69 (CAZ510),
Multnomah County, OR 33 of 33 (ORZ119/ORZ126), Pierce County, WA 21 of 21 (WAZ304).

How I checked it:
- Re-run: `npx vite-node --script bench/inside-tonight.ts bench/nws-winter-alerts-2026-12-18T03Z.json` (saved copy of tonight's
  46 winter alerts, trimmed to the fields used) → the numbers above. With no file it fetches live NWS ($0).
- Independent count straight from the saved feed in Python (alert SAME counties × the UGC zones each alert names, no app code): 421 moved. Same.
- NWS's own answer: for 30 homes (25 random + 5 in King County) I asked `api.weather.gov/points/{lat},{lon}` for the forecast zone:
  **30 of 30 match** `home-zones.json`. For 10 random "county-only" homes the NWS zone is also not in their county's alert zones: **10 of 10**.
- Tests: `tests/api/inside.test.ts` (point-in-polygon with holes, area building from UGC county/zone codes and polygons,
  every `insideBy` path) and `tests/api/v1.test.ts` (made-up homes: a made-up alert shape puts one home inside and one county-only).

Backward compatible: county counts (`homes`, `cited`, `anyPowerHeat`) are unchanged everywhere. The new numbers sit next to them
(`inside`, `countyOnly`). Storm replays, the sample, and the saved snapshot carry no zone list, so they keep the county rule
(`insideBy: "county-rule"`) until `scripts/snapshot-alerts.ts` also saves `areas` (one-line change, not my file — noted on BOARD).

## Storm replay

Uri covers Feb 13–20, 2021 UTC. Elliott covers Dec 21–26, 2022 UTC. A third replay, the January 2024 cold wave (Jan 12–17, 2024 UTC), is described after the crosswalk. All three use six-hour frames. The archive requests used the full months of February 2021 and December 2022 to include alerts already in effect when a replay begins. The archive supplies valid intervals and historical forecast zone shapes. A zone is linked to a same-state county when it overlaps at least 1% of that county's mapped area. County-coded alerts use their county ID directly.

The Uri and Elliott JSON files were built from the official IEM shapefiles, and so was the January 2024 file. Counts use the union of counties with a supported winter alert at any point in each UTC window. Each home is counted once by CCN. The CMS release date is Dec 2, 2026, and its three-year survey window runs Dec 2, 2023 through Dec 2, 2026.

**Today's 3-year citations placed on Uri's footprint.** Elliott uses the same CMS window. These counts describe the current CMS release over historical alert areas. They cannot establish what happened to a home during either storm.

| Replay footprint | Counties or county equivalents | Homes inside (county code match) | Cited homes inside (county code match) |
| --- | ---: | ---: | ---: |
| Uri, all covered areas | 2,768 | 11,854 | 5,500 |
| Uri, Winter Storm Warning in Texas | 254 | 1,177 | 435 |
| Elliott, all covered areas | 2,950 | 12,226 | 5,400 |

Uri cleared the threshold of more than 127 Texas counties. Uri has 32 six-hour frames, with a peak of 2,184 counties in a frame. Elliott has 24 frames, with a peak of 2,474. Each frame's county set and the full-window union were checked against the joined IEM intervals. The CMS citation counts were checked against hs3's per-home citation arrays.

### County boundary crosswalk

A direct county-code match undercounts two places where county codes changed. The replay map uses the older shapes. CMS lists homes with current codes.

- **Connecticut.** The map has the 8 old counties. CMS uses the 9 planning regions (09110–09190) that replaced them in 2022. The [Census county to planning-region file](https://www2.census.gov/geo/docs/reference/ct_change/ct_cou_to_cousub_crosswalk.txt) (SHA-256 13ad002564e3…) says which old counties each region overlaps, and `lib/geo/ct-region-counties.json` is built from it. Most regions overlap two or three old counties, so a region code alone cannot place a home. Each home is placed by its CMS coordinates inside the old county outlines from US Atlas. If the point falls just outside a coarse coastal outline, the nearest county within about 4–5 km is used (1 of 190 homes). The region table is only the fallback when coordinates are missing.
- **Alaska.** Former Valdez-Cordova (02261) became Chugach (02063) and Copper River (02066) in 2019. Both map back to 02261 ([Census county changes](https://www.census.gov/programs-surveys/geography/technical-documentation/county-changes/2010.html)). Two homes are affected.
- No other county code differs between the replay map and CMS. Every other code on the map is in the Census 2020 list, and every other CMS home code is on the map.

Placement of all 192 homes: 189 inside an old county outline, 1 nearest outline, 2 Alaska, 0 unassigned. The crosswalk changes no other home (checked for all 14,681).

| Replay footprint | Direct code match (homes / cited) | Crosswalk (homes / cited) | Gain |
| --- | ---: | ---: | ---: |
| Uri, all covered areas | 11,854 / 5,500 | **12,046 / 5,593** | +192 / +93 |
| Uri, Winter Storm Warning in Texas | 1,177 / 435 | 1,177 / 435 | none (no Texas change) |
| Elliott, all covered areas | 12,226 / 5,400 | **12,239 / 5,407** | +13 / +7 |

The earlier audit numbers are matched or explained. Elliott matches exactly (12,239 / 5,407). Uri is one home and one cited home higher than the audit's 12,045 / 5,592: the audit left one cited Connecticut home unassigned, and the crosswalk places it with the nearest-outline rule. Checked by `tests/bench/replay-crosswalk.test.ts`, which pins these counts.

CMS's own planning-region code and the home's coordinates disagree for 15 of the 190 Connecticut homes (for example a Meriden home listed under a different region than the Census town table gives Meriden). The crosswalk trusts the coordinates. This does not change any national count except through the placement above. The county join belongs to hs3 and is noted in the handoff.

`replayCounty(home)` in `lib/geo/replay-county.ts` is the function to use when joining homes to a replay. The replay page still joins by `home.countyFips` until its loader calls it.

The full-month archive join produced 18,671 county/event intervals for Uri's source month and 14,352 for Elliott's. It could not assign eight source rows for Uri (TXZ270, TXZ280) and five for Elliott (CAZ335, CAZ357, TXZ270, TXZ280). Those rows are outside the mapped result. PyShp reported orphaned polygon rings in some records and converted them into exterior rings. The builder repaired invalid geometry before applying the same-state overlap threshold.

### Third replay: January 2024 cold wave

`public-data/storms/jan-2024-cold.json`, id `jan-2024-cold`. Named by its dates only: no named storm covers it, and we do not invent one. It covers Jan 12–17, 2024 UTC in 24 six-hour frames. It was built with the same code as Uri and Elliott: `lib/alerts/iem-archive.py` (official IEM shapefile, county-coded rows used directly, forecast zones linked to counties at 1% overlap) and `lib/alerts/build-replays.ts` (`buildReplay`). The archive request used the full month of January 2024, so alerts already in effect on Jan 12 are included. The shapefile's earliest issue time is Jan 1 and its latest expiry is Feb 4, 2024 UTC.

| Replay footprint | Counties | Homes inside | Cited (E0041 or E0015) | Any power or heat citation (including generator tests) |
| --- | ---: | ---: | ---: | ---: |
| January 2024 cold wave, all covered areas | 2,816 | 12,357 | 1,284 | 5,600 |
| January 2024 cold wave, any kind of Warning | 1,721 | 6,183 | 780 | 2,920 |
| January 2024 cold wave, Winter Storm Warning in Texas | 47 | 279 | 2 | 95 |

Homes use the replay crosswalk (`replayCounty`) and each home counts once by CCN (14,681 homes, 14,681 distinct CCNs). Counts come from `bench/replay-counts.ts`. Run on Uri and Elliott it gives the numbers above (12,046 / 5,593 and 12,239 / 5,407 on the any-citation column; Uri 1,262 and Elliott 1,188 on the E0041/E0015 column), so the third replay uses the same rule. These are today's CMS citations laid over a past alert area. They do not say what happened to any home in January 2024. The older tables above use the broader any-citation count in their last column; the amber "cited" number everywhere on the site is E0041 or E0015 only.

Checks, all passed: 24 frames, first frame Jan 12 00:00Z and last Jan 17 18:00Z; peak of 2,076 counties in one frame; every frame's county list and the full-window union (2,816) match an independent recount from the 17,297 joined county/event intervals (frames mismatching: 0). The file passes `StormReplaySchema`. Event types in the window: Winter Weather Advisory 1,823 counties, Wind Chill Advisory 2,101, Winter Storm Warning 1,048, Wind Chill Warning 959, Blizzard Warning 218, Freeze Warning 56, Ice Storm Warning 18, Lake Effect Snow Warning 9. There are no Extreme Cold Warnings because NWS did not use that name until late 2024; Jan 2024 cold alerts were Wind Chill Warnings and Advisories.

Fourteen source rows could not be assigned to a county (UGCs AKZ845, AZZ543, CAZ335, CAZ357, TXZ270). CAZ335, CAZ357 and TXZ270 were also unassigned for Elliott or Uri. Those rows are outside the mapped result.

Sources [IEM warning archive](https://mesonet.agron.iastate.edu/request/gis/watchwarn.phtml) and [US Atlas county shapes](https://github.com/topojson/us-atlas).

### IEM download log

Official shapefile requests via curl from the Mac on 2026-12-17 12:47  Pacific time.

- uri-2021 — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2021-02-01T00%3A00Z&ets=2021-03-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWW%2CCW&significance=W%2CA%2CY — curl HTTP 200; bytes 39630; time 0.442204s. ZIP integrity passed.

- elliott-2022 — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2022-12-01T00%3A00Z&ets=2023-01-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWW%2CCW&significance=W%2CA%2CY — curl HTTP 200; bytes 280231; time 1.008667s. ZIP integrity passed.

The initial requests paired only three event/level values because IEM zips the parameters by position. These archives were superseded by the following requests with one level per event code.

- uri-2021, corrected — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2021-02-01T00%3A00Z&ets=2021-03-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWS%2CEC%2CWW%2CCW%2CWC&significance=W%2CW%2CW%2CW%2CW%2CW%2CW%2CA%2CA%2CY%2CY%2CY — curl HTTP 200; bytes 12564032; time 15.863032s. ZIP integrity passed and the archive was used for replay.

- elliott-2022, corrected — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2022-12-01T00%3A00Z&ets=2023-01-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWS%2CEC%2CWW%2CCW%2CWC&significance=W%2CW%2CW%2CW%2CW%2CW%2CW%2CA%2CA%2CY%2CY%2CY — curl HTTP 200; bytes 10507690; time 12.673442s. ZIP integrity passed and the archive was used for replay.

- jan-2024-cold — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2024-01-01T00%3A00Z&ets=2024-02-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWS%2CEC%2CWW%2CCW%2CWC&significance=W%2CW%2CW%2CW%2CW%2CW%2CW%2CA%2CA%2CY%2CY%2CY — curl HTTP 200; bytes 13127199; time 18.88s, Dec 17, 2026. ZIP integrity passed and the archive was used for replay (one level per event code from the start, so no re-request was needed).

All three shapefiles were usable. No VTEC, COW or JSON fallback requests were needed.

## County data

The Census 2020 lookup has 3,235 entries. US Atlas v3.0.1 supplies 3,231 county geometries. The county-only asset is 245,958 bytes measured using gzip. The replay join reads 3,230 shapes with positive area after decoding.

Sources [Census county codes](https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt) and [US Atlas](https://github.com/topojson/us-atlas).

## 40-home check

The seed 20261206 picks 40 distinct CCNs from the Dec 2, 2026 CMS provider file. Re-run on Dec 17, 2026 against the data now on `next` (the real publication, `public-data/`, release 2026-12-02): all **40 of 40 homes** match exactly between the app and the raw CMS files. A match means the same set of tag, survey date, correction date, "corrected" flag and CMS correction status. The 21 cited homes have 44 distinct citations, and all 44 carry CMS status "Deficient, Provider has date of correction" with a correction date on or before the release, so the app shows each as corrected. The other 19 homes have no qualifying citations in either source. The generator refuses to run unless the raw provider, fire safety and health CSV hashes match `public-data/meta.json`. Blank correction dates are compared as empty. The first run (earlier on Dec 17) used a scratch copy of the publication, because the CMS data had not landed on `next` yet. This run replaces it.

A separate check (hs6, a headless browser, 5 seconds between pages) opened the Medicare Care Compare fire-safety page for the same 40 homes. All 44 power citations matched on text, survey date and correction date. Care Compare shows the citation text, not the tag number, so that match is by text and date. The 17 older power rows it also shows are all dated before our window starts (2023-12-02). The heat tag F0584 was not checked there. The Care Compare column in `bench/handcheck-40.csv` stays blank, because that check lives in a separate file.

Re-run: `python3 bench/generate-handcheck.py <provider.csv> <fire.csv> <health.csv> --release 2026-12-02 --published public-data`. `tests/bench/handcheck.test.ts` pins the saved result and checks that `public-data/citations/` still serves the same citations for these 40 homes.

Source [CMS nursing home datasets](https://data.cms.gov/provider-data/topics/nursing-homes).
