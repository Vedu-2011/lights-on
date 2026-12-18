> **ARCHIVED Dec 18, 2026 (hs5, round 9). Do not quote from this file.** The live `/method` page (`app/method/page.tsx`) is the source,
> and the new limits text is in `docs/METHOD-LIMITS.md`. This draft is stale: its citation-order counts (1,060 / 4,129) are older than
> `docs/DATA-NOTES.md` (1,046 / 4,143), and its "91 counties" is the Dec 17, 2026 12:48 PM PST alert feed, not a current number
> (see the dated alert-count ledger in `docs/METHOD-LIMITS.md`, section 5). Kept only as history.

# /method — draft content (hs2, Dec 17, 2026)
Every number and link below is copied from hs3's docs/DATA-NOTES.md and hs4's docs/PROOF.md (work copies dated Dec 17, 2026). Nothing invented.

## What this site does
It puts two public lists side by side: counties under a winter alert right now (National Weather Service) and nursing homes that CMS lists as cited for emergency-power or heat problems (CMS inspection data).

## Sources
- Winter alerts: [NWS alerts service](https://www.weather.gov/documentation/services-web-alerts), active alerts, checked Dec 17, 2026 (91 counties at 12:48 PM PST). We send a User-Agent. If the service is down we show the last saved copy and its time.
- Nursing homes: CMS Provider Information ([4pq5-n9py](https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/4pq5-n9py), 14,681 rows).
- Fire safety citations (E and K tags): [ifjz-ge4w](https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/ifjz-ge4w), 200,112 rows.
- Health citations: [r5ix-sfxw](https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/r5ix-sfxw), 418,221 rows.
- All three: November 2026 data, released Dec 2, 2026, next update Jan 27, 2027. [CMS data dictionary](https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf).
- Counties: [FY2026 SSA–FIPS crosswalk (NBER)](https://doi.org/10.60592/rpkm-8m05) and [Census 2020 county file](https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt). 14,681 of 14,681 homes matched to a county.
- Storm replays: [Iowa Environmental Mesonet warning archive](https://mesonet.agron.iastate.edu/request/gis/watchwarn.phtml) and [US Atlas county shapes](https://github.com/topojson/us-atlas).

## The three-year window
Survey dates Dec 2, 2023 through Dec 2, 2026, inclusive. 5,308 older rows are left out. Homes are counted once, by CMS Certification Number (CCN).

## The tags, in plain words
- E0041 — Put emergency and standby power systems in place.
- E0015 — Plan for the basic needs of staff and patients during an emergency.
- K0918 — Have a generator or another power source that can supply service within 10 seconds.
- K0911 — Meet the rules for installing and maintaining electrical systems.
- K0916 — Have a battery-powered remote alarm panel where operating staff can reach it.
- F0584 — only when CMS's text names heat, heating, heaters or temperature. None of 9,059 rows this release did, so it adds nothing today.
Counts in window (citations / homes): E0041 1,073 / 961 · E0015 957 / 833 · K0918 7,798 / 5,998 · K0911 953 / 880 · K0916 530 / 513 · any tag 11,311 / 6,919.

## The order
Each home goes in the first group it fits: 1) E0041 or E0015 with no correction date listed (6 homes); 2) same tag in two or more inspection cycles (1,719); 3) scope and severity G–L (5); 4) E0041 or E0015 with a correction date listed (1,060); 5) other qualifying citations (4,129, all K tags). Then the 7,762 homes with none. Inside a group, more average daily residents first, then CCN.

## Honest limits
- A citation is a warning sign, not a prediction. It does not say what will happen in a storm.
- A blank correction date means "no correction date listed". It does not prove it is still open.
- CMS data updates about every two months. A home may have fixed things since.
- Alerts: NWS alerts come by forecast zone and county; we keep only whole-county codes. A county can be partly covered.
- Replays: today's citations placed on old alert areas. Not what anyone knew in 2021 or 2022. Connecticut (old counties vs planning regions) and Alaska (Valdez-Cordova split) are undercounted when matched by code. Adjusted: Uri 12,045 homes / 5,592 cited; Elliott 12,239 / 5,407.
- Whether the 40-home hand check against Care Compare is finished: pending (PROOF.md says pending).

## Check it yourself in 5 minutes
1. Pick a home on the site. Copy its name and state.
2. Search it on Medicare Care Compare (medicare.gov/care-compare).
3. Open its inspection history; find the survey date we show.
4. Or open the CMS fire safety file above and filter by the CCN shown on the home's page.
5. Tell us if it does not match.
