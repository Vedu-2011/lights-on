# Lights On — design direction (redesign-ui, ui3 job 010, Dec 19 2026)

Follows `~/Hackathons/_coord/design/DESIGN-GUIDE.md` section 6, row "Lights On (Hackstead)". This file refines it; it does not replace it.

## The artifact: the storm warning board
The wall in an emergency operations center: a dark board, the NWS hazard colors doing one job each, a map that is lit
where the alerts are, and readouts in condensed capitals with times in a fixed-width font. Lights On is that board for one
question: which nursing homes inside tonight's alerts were cited for emergency power or supplies.

## Palette (CSS variables in `app/globals.css`)
| Token | Hex | Its one job |
|---|---|---|
| `--ink` (board) | `#0B1016` | The board itself. Dominant field on every page. |
| `--ink-2` (panel) | `#131B24` | Raised panels that group a readout (the hazard board, map frame, clickable rows on hover). |
| `--ink-3` (control) | `#1C2733` | Controls you press: inputs, ghost buttons, toggles. |
| `--paper` (board text) | `#EEF2F5` | All main text. Cool board white, not cream. |
| `--muted` | `#8C99A7` | Second-level text: labels, times, units. |
| `--lamp` (accent) | `#F5B544` | ONLY "cited": a home federal inspectors cited for emergency power or supplies. Also the main button, because the button leads to those homes. |
| `--cold` | `#9CC3DE` | Links. |
| `--alert` | `#FF8A5B` | "Not listed as corrected" (same role as before). |
| `--nws-warning` | `#FF69B4` | Warning rows/chips. NWS "Winter Storm Warning" color (Hotpink). |
| `--nws-watch` | `#4682B4` | Watch rows/chips. NWS "Winter Storm Watch" color (Steelblue). |
| `--nws-advisory` | `#7B68EE` | Advisory rows/chips. NWS "Winter Weather Advisory" color (Mediumslateblue). |

NWS colors are copied from the official hazard color table, https://www.weather.gov/help-map (page dated Mar 10 2025,
read Dec 19 2026). They are used only as solid color keys next to the matching alert level, never as text color and never
as decoration. The three are the colors of the most common winter product at each level; the app groups every winter
product into those three levels (`countyLevel` in lib/data).

## Type
- Display: **Barlow Condensed** (600/800) — the board: headline, readout numbers, section heads.
- Text: **Barlow** (400/500/600) — body and UI.
- Times and counts on the board: **JetBrains Mono** (400/500) — every timestamp and data date.
- All three via `next/font/google` in `app/layout.tsx`. This is the pair assigned in DESIGN-GUIDE section 6; no swap needed.
- Scale: body 17/18px; h1 hero 34px (phone) → 64px (1440); board numbers 40px → 56px in Barlow Condensed 800 vs body 400.
  Tabular figures everywhere (`font-variant-numeric: tabular-nums`).

## Signature move: the hazard board
Each alert level is one board row: a solid square in its NWS color, the level in condensed capitals, then counties /
homes inside / cited in mono, cited in lamp amber. Above it, the "valid as of" time in mono like an NWS product header.
It sits next to the live map in the hero. The same row style can be reused on gallery cards and in the video.

## Home first screen
- Hero = the real map of tonight's alerts (from the app's own data) + the headline sentence (same three numbers) + the hazard board.
- ONE action: "See all N counties" (jumps to the county list).
- One short caveat line + "How I got this" link to `/method#reading-tonight`.

## What I REMOVE from today's home page (and where each piece went)
1. Newsreader serif + Public Sans → Barlow Condensed + Barlow + JetBrains Mono.
2. Amber eyebrow "For emergency managers, first responders and families…" → first line of the "Why I built this" band.
3. Second hero link "Find a home by name" → stays in the nav ("Find a home") and under the county list.
4. Long "Each county counts once, under its strongest alert…" note → method page, new section "Reading tonight's numbers".
5. "Cited means an inspector wrote it up… It tells you who to call first." → one short hero line; the full text moves to the method section.
6. "Counting every home in an alerted county…" county-wide line → under the county list heading (same words, same test id).
7. Duplicate "Inspections from CMS data released …" hero line → already in the top data strip and the footer.
8. Six nav links → four: Find a home · Call list · Storm replays · How I got this. "Tonight" = the logo. "Research" stays in the footer.
   (There is no Spanish version of this site, so there is no language switch.)
9. Pill-shaped map toggles and rounded panels → square board toggles, 2px radius.

## Slop check (DESIGN-GUIDE section 5), run Dec 19 2026
| Check | Result | Notes / fix |
|---|---|---|
| Squint test | PASS | Blurred, the home page is a dark board: a big lit map on the right, pink / steel-blue / slate-blue squares on the left. Not "a cream page with a number". |
| Swap test | PASS | Put "Owed" or "By the Book" on it and the NWS-colored hazard board, storm map and mono alert times make no sense. |
| Zero section-2 items | PASS | Diff grep for `indigo\|violet\|purple\|Inter\|border-gray-200\|hairline\|1px solid\|Roboto` = no hits. No card grid, no pill badges (map toggles are now square), no blob backgrounds, no emoji icons. Nav = 4 links. The only `1px solid` left in the app is the printed call-list table (`@media print`, paper), not the screen. The hero has no card wrapper; the hazard board rows sit on a panel because they are one grouped readout. |
| Hero = real data + one action | PASS | Tonight's live NWS alert map with the CMS homes on it, the real counts, one button ("See all N counties"). |
| Under 25 words of small text on the first screen | PASS | "Active as of <time>" (6) + "Cited means written up in the last three years, not a forecast. How I got this" (15) = 21. The level meanings and the long notes moved to /method#reading-tonight. Not counted: the data-date strip at the very top, which SETUP rule 3 requires on every page. |
| Before/after shots | see handoff | `_coord/design/after/lights-on-{375,1440}.jpg` |
| Tests, typecheck, lint, Playwright + axe | see handoff | Step 7 gate results are in the handoff. |
