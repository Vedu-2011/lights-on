# Lights On — screen recording shot list

Record each clip on its own (easier to fix one). S01–S13 match the voice segments V01–V13 in docs/video/VOICEOVER.md.
Setup: LIVE site (main, after "merge"), 1920×1080, browser zoom 125%, bookmarks bar hidden, notifications off, one tab.
Phone clip: Chrome DevTools device mode, 375 px wide. Move the mouse slowly; let each thing sit still for 1 s before you move on.
Record each clip **2–3 s longer** than its slot so there is room to trim.

| Clip | Page | Action (in order) | Seconds |
|---|---|---|---|
| S01 | `/` | Page already loaded, mouse off to the side. Slow zoom (editor or Ctrl+scroll) onto the headline sentence, then the map. | 17 |
| S02 | `/` | Hover the "Lights On" logo, then move along the data strip at the top ("NWS alerts as of …", "CMS … Dec 2, 2026"). | 3 |
| S03 | OIG report page → `/` | Open the OIG report (URL in RECORDING-CHECKLIST step 4). Highlight the sentence "118 nursing homes in Texas lost power" (Ctrl+F works). Hold 8 s. Switch back to `/`. | 22 |
| S04 | `/` | Point at "NWS alerts as of …" (2 s), then "CMS inspection data released Dec 2, 2026" (2 s). Scroll down past the map to the county list. Click the county you picked. | 21 |
| S05 | `/county/[fips]` | Hover the alert banner (3 s). Hover row 1, then row 2, including the plain-words line under each (4 s each). | 25 |
| S06 | `/county/[fips]` | Hover the forecast line under the alert ("Tonight near these homes: …  NWS forecast issued …"). Hold 6 s. **Skip if not on the page.** | 16 |
| S07 | `/county/[fips]` | Point at a "No correction date listed" label, then a "CMS lists it as corrected on …" label (one each). | 14 |
| S08 | `/home/[ccn]` | Click the top home. Hover its first citation: name, date, status (3 s each). Hover the forecast line if there. Scroll to "If you're calling before the storm" and hold. | 30 |
| S09 | `/for-responders?county=[fips]` | Scroll back up on the single-home page, click "Call list for this county". Hover the "Called / notes" column (3 s), and the phone column 🔄 if there is one. Click Print → hold the print preview 2 s → Cancel. Hover "Download CSV". | 24 |
| S10 | `/storm/uri-2021` | Click "Uri, 2021" in the nav. Point at the blue box at the top (3 s). Press Play; let 4–5 frames run; Pause. Hold on the Texas line (🔄 48 cited / 435 any power or heat citation) 2 s. | 28 |
| S11 | `/` findings block, or 2 title cards → GitHub | 🔄 If `/` has a findings block (hs1 round 5), scroll to it and hover finding 1 (8 s), then finding 2 with its caveat (10 s), then the GitHub step below. Otherwise: Card 1 (5 s): "240 homes cited on 2 or more different days (2023–2026)". Card 2 (6 s): "Nevada: 46 of 65 homes cited · Whole US: 1,637 of 14,681 (about 1 in 9)" + small line "May reflect how each state's inspectors write things up. The data can't tell which." Both cards: "CMS data released Dec 2, 2026" at the bottom. Make the cards in the video editor: big dark text on a light background, no thin borders. Then 🔄 github.com/Vedu-2011/lights-on/blob/main/docs/FINDINGS.md: scroll to finding 2's "Exact query" and hold 4 s (only after "merge"; otherwise cards only, hold each longer). | 26 |
| S12 | `/method` | Click "How this works". Scroll to the limits part (hold 6 s), then to the proof / "check it yourself" part (hold 6 s). 🔄 If that part still says "44 of 44", stop at the limits part and cut to a title card: "203 of 203 power citations matched Care Compare · 120 homes · checked by a script". | 20 |
| S13 | `/` at 375 px → `/developers` → headline → title card | Device mode 375 px on `/`, hold 3 s, scroll a little (AI line). Open `/developers` at full width, hover the first endpoint (3 s) (API line). Cut to the home page headline (closing line). End card: the live URL (🔄 lights-on-theta.vercel.app unless the URL changes) for 4 s. | 22 |
| | | **Total** | **4:28** |

Without S06: 4:12.

## Before pressing record
- Open the county once so it's cached (no spinner in S05).
- If the strip says "(saved copy)", the Weather Service is down: keep it, and use the line in SCRIPT.md "If the Weather Service is down".
- If `/` says no winter alerts: use the calm-night order in VOICEOVER.md.
- Check every number on screen matches the 🔄 box in SCRIPT.md before you make the voice clips.
