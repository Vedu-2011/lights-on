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

---

# Round 2: Vedhanth's house style (ui3 job 020, Dec 19 2026, night)
Source: `_coord/design/VEDHANTH-TASTE.md` (juanmora.co feel: huge type, GSAP, soft 3D, glowing edges, capsule nav), on top of
the round-1 storm board above. I took juanmora's *feel* only. No code, images, fonts (Goga) or text were copied from it.

## Decisions (made headless; nobody to ask)
- **Stay dark.** DESIGN-GUIDE section 6 gives Lights On a dark ops board, and that guide wins on per-project look. The juanmora
  warmth comes from the lamp amber instead: a soft amber glow at the edges of the viewport, amber rim light on the 3D object,
  and the counted-up number in amber. The base stays the cold board ink, so the amber reads as "a light left on in the storm".
- **Palette (5 named values):** board ink `#0B1016` · panel `#131B24` · board white `#EEF2F5` · lamp amber `#F5B544` (cited +
  main action + glow) · storm steel `#4E6B85` (second tone of the two-tone headline, the 3D cable). NWS hazard colors keep their
  round-1 roles.
- **Type:** the same assigned trio (Barlow Condensed / Barlow / JetBrains Mono). The display line is Barlow Condensed 800 at
  clamp(88px, 13vw, 232px), tracking -0.02em, line-height 0.86. It's two-tone: the number in amber, "cited" in board white,
  and the rest in storm steel.
- **The one memorable thing:** the number of cited homes inside tonight's alerts counts up in giant amber type. A glowing power
  line hangs across the hero in 3D. A pulse of light runs along it and it sways when you move the mouse. Then the hazard
  board bars draw in like an ops wall lighting up.
- **No language switch.** The job mentions Spanish, but this app has no Spanish version (no /es routes). Making one would be new
  content, not a restyle. So the capsule is logo chip + 4 links, and there is no language chip.
- **The h1 stays the full sentence** with the same test ids. The giant number line sits above it and is `aria-hidden`, because it
  repeats the h1's numbers. Screen readers read the sentence once. Tests that read the h1 still see the final numbers: the
  count-up only animates the decorative line, never the h1.

## First screen (1440)
```
            ┌──────────────────────────────────────────────┐
            │ (●) LIGHTS ON │ Find a home  Call list  Storm replays  How I got this │   ← floating capsule
            └──────────────────────────────────────────────┘
 45 CITED                                    ~~~~ glowing power line (3D) ~~~~
 HOMES IN TONIGHT'S STORM                     sways, pulse of amber light runs along it
 228 counties are under winter weather warnings… 279 nursing homes… 45 were cited… (h1, 30px)
 [ SEE ALL 228 COUNTIES ]   Active as of Sat Dec 19, 8:21 PM PST · How I got this
 ───── amber glow at the viewport edges ─────
```
Below: the live map + hazard board (round 1, bars draw in), the pinned "How it works" (4 steps with real app parts),
a horizontal row of past storm replays, the county list, findings, why I built this.

## Motion system
- `components/motion/Motion.tsx`: one client provider. Lenis smooth scroll, GSAP ScrollTrigger driven by Lenis' scroll event and
  gsap.ticker, CustomEase "board" = `0.65,0,0.35,1` and "enter" = `0.23,1,0.32,1`.
- Helpers: `[data-split]` = SplitText line rise + un-blur, 70 ms stagger. `[data-count]` = count-up. `[data-draw]` = bars draw in.
  `[data-magnetic]` = magnetic hover (only fine pointers).
- Every intro animation ends by 2.5 s, so shots and recordings always look finished.
- prefers-reduced-motion: no Lenis, no reveals, no 3D, no pin. The final state shows at once (the provider returns early, and CSS
  never hides anything unless `html.motion` is set).
- No-JS safety: the content is only hidden when an inline head script has added `html.motion`. A CSS animation shows it
  anyway after 3 s if GSAP never runs.

## Packages added (step 1) and license note
gsap 3.15.1 · lenis 1.3.32 · three 0.187.0 · @react-three/fiber 9.8.2 · @react-three/drei 10.7.9 · @types/three (dev).
GSAP license: the npm README (read Dec 19 2026) says "Thanks to Webflow, GSAP is now 100% FREE including ALL of the bonus
plugins like SplitText, MorphSVG… even for commercial use", under GreenSock's standard "no charge" license
(https://gsap.com/standard-license). SplitText, ScrollTrigger and CustomEase ship inside the public `gsap` package. Lenis is MIT,
and three / R3F / drei are MIT.

## Round 2 build notes (job 020, Dec 19 2026)
- **Hydration:** the reveal code first ran from the layout and changed the hero text before the page hydrated (React error
  418). It now lives in `PageMotion`, rendered inside `app/page.tsx`, so it runs only after the page has hydrated.
  Smooth scroll (Lenis) stays in the layout.
- **3D:** `PowerLine3D` loads only after the load event and idle time, only at 768px+, with WebGL, and without reduced
  motion. Everywhere else you see `public/power-line.webp`, a still captured from the real scene. The canvas fades in over
  that still and never covers the button. Snowfall uses a fixed seed, so every visit looks the same.
- **How it works (pinned):** four steps, each beside a panel of real app UI showing tonight's real totals (alert types,
  homes inside, cited inside with the two tag names, counties with call lists). It pins and cross-fades only at 900px+
  with motion on. Phones, reduced motion and no-JavaScript visitors see the same four steps stacked. The panels are
  framed like small screens on purpose: they stand for the app's own UI. That's why there's a card frame here and nowhere else.
- **No language chip:** the app has no Spanish version, so I didn't add a switch that leads nowhere. Question logged in
  NEEDS-VEDHANTH.md.
- **Parallax row:** I left out a storm-replay row. There are only two storms, and a fourth dense section would undo the
  subtraction pass. Instead, the two "What the data shows" findings drift at two speeds.

### Subtraction pass (round 2)
1. Removed step 4's county rows (King, Spokane, Yakima): they repeated the county list right above. Now it shows the
   county count and the call-list link.
2. Removed a repeated step-title label inside each panel (the step heading already says it).
3. Did not build the storm-replay row (see above).

### Slop check, round 2
| Check | Result |
|---|---|
| Squint test | Pass: a dark board, a giant amber count, a power line in a storm. Reads as Lights On. |
| Swap test | Pass: the hero is tonight's cited count and a power line; it doesn't fit By the Book, Wattch or Owed. |
| Banned items (indigo/violet/purple, Inter, border-gray, transition-all, rounded-full buttons) | Pass: grep of app/ and components/ is empty. |
| Hero = real data + one action | Pass: the cited count from `joinAlerts`, plus one button (See all counties). |
| Under 25 small words on the first screen | Pass: the h1 sentence is the only small text in the hero. The board note sits below the fold at 1440. |
| Screenshots 375/1440 | `_coord/design/after/lights-on-r2-*` (step 7) |
| Tests / axe | axe at 375 and 1440: 0 violations. Full gate results are in the handoff. |
