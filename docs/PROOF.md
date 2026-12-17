# Lights On proof

## Live alerts

The refreshed Dec 17, 2026 NWS snapshot contains **91 counties** as of **20:48:53 UTC (12:48:53 PM PST)**. The refresh used the active-alerts endpoint with the LightsOn User-Agent. The saved timestamp was independently checked against the clock, and every listed county code was unique with an expiry after that timestamp. The route gives the saved time during an outage. It keeps whole-county SAME codes, orders warnings before watches and advisories, and reports the latest expiry among the county's listed events.

Source [NWS alerts service](https://www.weather.gov/documentation/services-web-alerts).

## Storm replay

Uri covers Feb 13–20, 2021 UTC. Elliott covers Dec 21–26, 2022 UTC. Both use six-hour frames. The archive requests used the full months of February 2021 and December 2022 to include alerts already in effect when a replay begins. The archive supplies valid intervals and historical forecast zone shapes. A zone is linked to a same-state county when it overlaps at least 1% of that county's mapped area. County-coded alerts use their county ID directly.

Both storm JSON files were built from the official IEM shapefiles. Counts use the union of counties with a supported winter alert at any point in each UTC window. Each home is counted once by CCN. The CMS release date is Dec 2, 2026, and its three-year survey window runs Dec 2, 2023 through Dec 2, 2026.

**Today's 3-year citations placed on Uri's footprint.** Elliott uses the same CMS window. These counts describe the current CMS release over historical alert areas. They cannot establish what happened to a home during either storm.

| Replay footprint | Counties or county equivalents | Homes inside (county code match) | Cited homes inside (county code match) |
| --- | ---: | ---: | ---: |
| Uri, all covered areas | 2,768 | 11,854 | 5,500 |
| Uri, Winter Storm Warning in Texas | 254 | 1,177 | 435 |
| Elliott, all covered areas | 2,950 | 12,226 | 5,400 |

Uri cleared the threshold of more than 127 Texas counties. Uri has 32 six-hour frames, with a peak of 2,184 counties in a frame. Elliott has 24 frames, with a peak of 2,474. Each frame's county set and the full-window union were checked against the joined IEM intervals. The CMS citation counts were checked against hs3's per-home citation arrays.

A county-code match understates coverage where county identifiers changed. The replay map still uses the eight old Connecticut counties and former Valdez-Cordova (02261) in Alaska. The CMS join uses Connecticut's current planning regions and Alaska's replacement codes. An audit assigned 189 of 190 Connecticut homes to the old map using CMS coordinates and assigned both Chugach homes to former Valdez-Cordova using the Census split. The adjusted totals for matched homes are **12,045 homes and 5,592 cited homes** for Uri and **12,239 homes and 5,407 cited homes** for Elliott. One cited Connecticut home could not be assigned to an old county in the audit. The published replay JSON uses the existing map identifiers, and the table reflects the app's direct county-code join. [Census geography changes](https://cdn.www.census.gov/programs-surveys/economic-census/geographies/levels/2022-levels.html) and [Alaska county split](https://www.census.gov/programs-surveys/geography/technical-documentation/county-changes/2010.html).

The full-month archive join produced 18,671 county/event intervals for Uri's source month and 14,352 for Elliott's. It could not assign eight source rows for Uri (TXZ270, TXZ280) and five for Elliott (CAZ335, CAZ357, TXZ270, TXZ280). Those rows are outside the mapped result. PyShp reported orphaned polygon rings in some records and converted them into exterior rings. The builder repaired invalid geometry before applying the same-state overlap threshold.

Sources [IEM warning archive](https://mesonet.agron.iastate.edu/request/gis/watchwarn.phtml) and [US Atlas county shapes](https://github.com/topojson/us-atlas).

### IEM download log

Official shapefile requests via curl from the Mac on 2026-12-17 12:47  Pacific time.

- uri-2021 — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2021-02-01T00%3A00Z&ets=2021-03-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWW%2CCW&significance=W%2CA%2CY — curl HTTP 200; bytes 39630; time 0.442204s. ZIP integrity passed.

- elliott-2022 — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2022-12-01T00%3A00Z&ets=2023-01-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWW%2CCW&significance=W%2CA%2CY — curl HTTP 200; bytes 280231; time 1.008667s. ZIP integrity passed.

The initial requests paired only three event/level values because IEM zips the parameters by position. These archives were superseded by the following requests with one level per event code.

- uri-2021, corrected — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2021-02-01T00%3A00Z&ets=2021-03-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWS%2CEC%2CWW%2CCW%2CWC&significance=W%2CW%2CW%2CW%2CW%2CW%2CW%2CA%2CA%2CY%2CY%2CY — curl HTTP 200; bytes 12564032; time 15.863032s. ZIP integrity passed and the archive was used for replay.

- elliott-2022, corrected — https://mesonet.agron.iastate.edu/cgi-bin/request/gis/watchwarn.py?accept=shapefile&sts=2022-12-01T00%3A00Z&ets=2023-01-01T00%3A00Z&limitps=1&phenomena=BZ%2CIS%2CWS%2CLE%2CEC%2CWC%2CFZ%2CWS%2CEC%2CWW%2CCW%2CWC&significance=W%2CW%2CW%2CW%2CW%2CW%2CW%2CA%2CA%2CY%2CY%2CY — curl HTTP 200; bytes 10507690; time 12.673442s. ZIP integrity passed and the archive was used for replay.

Both required shapefiles were usable. No VTEC, COW or JSON fallback requests were needed.

## County data

The Census 2020 lookup has 3,235 entries. US Atlas v3.0.1 supplies 3,231 county geometries. The county-only asset is 245,958 bytes measured using gzip. The replay join reads 3,230 shapes with positive area after decoding.

Sources [Census county codes](https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt) and [US Atlas](https://github.com/topojson/us-atlas).

## 40-home check

The seed 20261206 picks 40 distinct CCNs from the Dec 2, 2026 CMS provider file. All **40 of 40 homes** matched exactly between the app and the raw files on the set of tag, survey date and correction date triples. The 21 cited homes had 44 distinct triples. The other 19 homes had no qualifying citations in either dataset. The app column used the hs3 scratch publication (commit ffcdc47), because the CMS data had not landed on next when this check ran. The raw provider, fire safety and health CSV hashes matched that release's metadata. Blank correction dates are compared as null. The Care Compare column is blank for a separate person-led check.

Source [CMS nursing home datasets](https://data.cms.gov/provider-data/topics/nursing-homes).
