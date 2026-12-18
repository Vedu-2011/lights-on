# Lights On — screen recording shot list

Record each clip on its own (easier to fix one). S01–S13 match the voice segments V01–V13 in docs/video/VOICEOVER.md.
Setup: LIVE site (main, after "merge"), 1920×1080, browser zoom 125%, bookmarks bar hidden, notifications off, one tab.
Phone clip: Chrome DevTools device mode, 375 px wide. Move the mouse slowly; let each thing sit still for 1 s before you move on.
Record each clip **2–3 s longer** than its slot so there is room to trim.

| Clip | Page | Action (in order) | Seconds |
|---|---|---|---|
| S01 | `/` | Page already loaded, mouse off to the side. Slow zoom (editor or Ctrl+scroll) onto the headline sentence, then the map. | 22 |
| S02 | `/` | Hover the "Lights On" logo, then move along the data strip at the top ("NWS alerts as of …", "CMS … Dec 2, 2026"). | 5 |
| S03 | OIG report page → `/` | Open the OIG report (URL in RECORDING-CHECKLIST step 4). Highlight the sentence "118 nursing homes in Texas lost power" (Ctrl+F works). Hold 8 s. Switch back to `/`. | 20 |
| S04 | `/` | Point at "NWS alerts as of …" (2 s), then "CMS inspection data released Dec 2, 2026" (2 s). Scroll down past the map to the county list. Click the county you picked. | 18 |
| S05 | `/county/[fips]` | Hover the alert banner (3 s). Hover row 1, then row 2, including the plain-words line under each: the one citation that set its place (4 s each). | 22 |
| S06 | `/county/[fips]` | Hover the forecast line under the alert ("Tonight near these homes: …  NWS forecast issued …"). Hold 6 s. **Skip if not on the page.** | 14 |
| S07 | `/county/[fips]` | Point at a "No correction date listed" label, then a "CMS lists it as corrected on …" label (one each). | 10 |
| S08 | `/home/[ccn]` | Click the top home. Hover its first citation: name, date, status (3 s each). Hover the forecast line if there. Scroll to "If you're calling before the storm" and hold. | 26 |
| S09 | `/for-responders?county=[fips]` | Scroll back up on the single-home page, click "Call list for this county". Hover the phone column (2 s) and the "Called / notes" column (3 s). Click Print → hold the print preview 2 s → Cancel. Hover "Download CSV". | 21 |
| S10 | `/storm/uri-2021` | Click "Uri, 2021" in the nav. Point at the box at the top (3 s). Press Play; let 4–5 frames run; Pause. Hold on the Texas line ("48 homes cited … in the 254 Texas counties that got a warning") 3 s. | 26 |
| S11 | `/` "What the data shows" | Back to `/`, scroll to "What the data shows". Hover finding 1, the 240 line (8 s), then finding 2, the Nevada line and its caveat ("This data can't tell which.") (12 s). Optional: click "All findings and how I counted them" for the last 3 s. | 29 |
| S12 | `/method` | Click "How this works". Scroll to "What this cannot tell you" (hold 6 s), then to "How I checked it" and hover "203 of 203" and "130 homes in three rounds" (hold 6 s). | 25 |
| S13 | `/` at 375 px → `/developers` → headline → title card | Device mode 375 px on `/`, hold 3 s, scroll a little (AI line). Open `/developers` at full width, hover the first endpoint (3 s) (API line). Cut to the home page headline (closing line). End card: the live URL (🔄 lights-on-theta.vercel.app unless the URL changes) for 4 s. | 23 |
| | | **Total** | **4:21** |

Without S06: 4:07. Without S06 and S07: 3:57.

## Before pressing record
- Open the county once so it's cached (no spinner in S05).
- If the strip says "(saved copy)", the Weather Service is down: keep it, and use the line in SCRIPT.md "If the Weather Service is down".
- If `/` says no winter alerts: use the calm-night order in VOICEOVER.md.
- Check every number on screen matches the 🔄 box in SCRIPT.md before you make the voice clips.
