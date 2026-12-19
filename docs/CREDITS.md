# Credits — Lights On

## Data (all public, used under their open terms)
- **CMS Provider Data Catalog — Nursing Home Provider Information** (id 4pq5-n9py): which homes exist, beds, residents, and (for the research dataset) ownership type, chain and the urban flag.
- **CMS — Nursing Home Fire Safety Citations** (id ifjz-ge4w): emergency power and electrical citations (K-tags) and emergency preparedness citations (E-tags) — CMS puts both in this file.
- **CMS — Nursing Home Health Citations** (id r5ix-sfxw): heat and temperature citations (F0584).
- **National Weather Service API (api.weather.gov)**: live winter alerts by county, and the /points, gridpoint forecast and hourly
  forecast for tonight's low and wind chill at each home.
- **NWS Public Forecast Zones shapefile** (z_16ap26, effective Apr 16, 2026, https://www.weather.gov/gis/PublicZones): which forecast
  zone each home sits in, so a zone-based alert counts only the homes really inside it.
- **Iowa Environmental Mesonet (IEM), Iowa State University**: archived past alerts for the replay.
- **NBER SSA–FIPS county crosswalk**: turns CMS county codes into standard county codes.
- **US Census Bureau county codes (FIPS)**: county names and codes.
- **us-atlas (Mike Bostock)**: county map shapes.
- **US Census Bureau Connecticut county → planning-region file** (www2.census.gov/geo/docs/reference/ct_change/): Connecticut's new county-level codes.
- **Medicare Care Compare (medicare.gov)**: each home's public fire-safety page, used to hand-check 203 power citations in 130 homes (/method#checked).

## Rules and studies quoted on /research and /method
- **CMS emergency preparedness rule**, 81 FR 63860 (Federal Register, Sept 16, 2016; nursing homes: 42 CFR 483.73): where the E tags come from; must be in place by Nov 15, 2017.
- **CMS memo S&C 17-29-ALL** (June 2, 2017): the surveyor guidance (Appendix Z) for those tags.
- **Festa N, et al., BMJ Public Health 2026** (doi:10.1136/bmjph-2025-003148): 294 homes after Hurricane Michael; no preparedness citation predicted worse resident outcomes.

## Libraries
- Next.js and React (Vercel / Meta) — the site. Tailwind CSS — styling. Zod — checks data shapes.
- d3-geo (Mike Bostock / Observable) — places home dots on the map. topojson-client — turns the us-atlas file into shapes.
- Fonts: Newsreader (Production Type) and Public Sans (USWDS / GSA), both from Google Fonts under the SIL Open Font License.
- Vitest — unit tests. Playwright — browser tests. axe-core (Deque) via @axe-core/playwright — accessibility checks.
- EAGLE-I power outage data (Oak Ridge National Laboratory for the US Department of Energy): Brelsford et al., "A dataset of recorded electricity outages by United States county 2014-2022", Scientific Data 2024, doi:10.1038/s41597-024-03095-5; data doi:10.6084/m9.figshare.24237376, license CC BY 4.0. Suggested by Dr. Joan Casey (University of Washington); a data suggestion, not an endorsement.

## AI tools used
- **Claude Code (Anthropic)** wrote the site skeleton, data contracts, pages and tests, and planned the work.
- **Codex (OpenAI)** wrote the data pipeline and the alerts/replay code, and reviewed code.
- Vedhanth chose the idea, set the rules, tests the site and records the video.

## Video music and voice
- The quiet music bed in the final demo video is generated with ffmpeg from plain sine-tone chords (see `docs/video/make-final.py`). It uses no recording or sample from anyone else, so there is nothing to license.
- The narration is the macOS built-in voice (Samantha) reading `docs/SCRIPT.md`.
