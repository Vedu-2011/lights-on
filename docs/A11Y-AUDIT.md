# Accessibility deep pass — round 8 (hs7, Dec 17, 2026) — report only

Built `next` at 81e4d8a, served with `next start` on port 3025. Scripts: `docs/a11y/audit.mjs` (axe + structure + keyboard + zoom + motion + print)
and `docs/a11y/extra-checks.mjs` (skip link, ring contrast, focus covered, text zoom, replay live region). Raw output: `docs/a11y/audit-output.json`.
No app files were changed.

## Result in one line
axe found **0 violations (any impact, including best-practice and WCAG 2.2 AA tags)** on 14 URLs at 375 and 1440. The keyboard, zoom, landmark and
map-alt checks are clean. There is **1 real finding (replay screen-reader chatter)** and 5 small ones.

## What I checked, and what I saw
| Check | Pages | Result |
|---|---|---|
| axe (wcag2a/aa, 21a/aa, 22aa, best-practice) | `/`, `/search`, `/search/seattle`, `/search/zzqq`, `/county/53033`, `/county/06003`, `/county/00000`, `/home/505182`, `/home/ZZZZZZ`, `/storm/uri-2021`, `/method`, `/for-responders`, `/developers`, `/es` (404) × 375, 1440 | **PASS** — 0 violations |
| Landmarks | all | PASS — exactly one `main`, `nav`, `header`, `footer`; `lang="en"`; unique, specific `<title>`s |
| Headings | all | PASS — one `h1` per page (404 pages too), no skipped levels |
| Skip link | `/county/53033` | PASS — first Tab stop; Enter moves focus to `main#main` (tabindex -1) |
| Focus order | all | PASS — logical, matches reading order; first 3 stops are Skip · Lights On · Tonight |
| Visible focus | all, up to 60 stops each | PASS — every stop has a 3px amber outline; the map-view radios draw the ring on their label |
| Focus ring contrast (amber #F5B544 vs surface behind it, need 3:1) | 7 page types, 1,000+ controls | PASS — 0 below 3:1 (the site is dark-on-dark, so amber rings are strong) |
| Focus hidden by sticky header (2.4.11) | `/for-responders`, 70 tabs | PASS — nothing covered (no sticky/fixed header) |
| Map alt text | `/`, `/county/53033` | PASS — see below |
| Color-only meaning (amber) | maps, key | PASS with a note — see finding 5 |
| Zoom 200% and 400% (640 px / 320 px wide) | all 14 URLs | PASS — 0 px sideways scroll |
| Text-only zoom 200% | `/` | PASS — no sideways scroll, nothing clipped |
| Reduced motion | `/storm/uri-2021`, `/` | PASS — 0 running animations; Play no longer autoplays, it steps one snapshot per press |
| Print | `/`, `/county/53033`, `/home/505182`, `/for-responders` | PASS on what I could read: white page, #1A1A1A text, nav hidden, 0 px overflow. NOT RUN: a visual PDF check |

**Map alt text does describe the data.** (The 92 and 138 below are from the Dec 17, 2026 build; the alert feed time was not recorded. See the dated alert-count ledger in `docs/METHOD-LIMITS.md`.) Home region map: "92 counties under alerts are shaded lighter blue. 138 amber dots mark homes inside an
alert that were cited for emergency power or heat; the most are in King, Pierce, Alameda, Snohomish, Multnomah." The US map and the county
close-up say the same kind of thing. The Texas replay map and the chart are `role="img"` with a label.

## Findings
| # | Sev | What | Where | Fix | Owner lane |
|---|---|---|---|---|---|
| 1 | **Medium** | **The replay speaks on every step.** `<p aria-live="polite">Snapshot N of 32 …</p>` changes each tick while playing: 8 changes in 5 seconds. A screen reader will queue or chatter through them and the user can't tell what matters. | `components/storm/ReplayPlayer.tsx:66` | Drop `aria-live` while `playing`; announce only when paused or when the slider moves (e.g. set `aria-live={playing ? "off" : "polite"}`). Optionally one "Playing" / "Paused at <date>" status message. | hs2 |
| 2 | Low | With reduced motion on, the button still says "Play" / "Play from the start" but it steps one snapshot per press. | `ReplayPlayer.tsx:73-85` | Label it "Next snapshot" when reduced motion is on. | hs2 |
| 3 | Low | The snapshot chart (`role="img"`) is only labeled "Counties under an alert at each snapshot, taken six hours apart". It doesn't give the numbers a blind user would want (peak counties, peak cited homes, date). | `ReplayPlayer.tsx:139` | Add the peak line to the label, or a visually hidden sentence next to it. The facts below the map already give per-snapshot numbers. | hs2 |
| 4 | Low | Small tap targets on phones: footer links 16–19 px tall, "Uri, 2021" nav link 20×39, phone-number and "on Medicare Care Compare" links 17 px tall on `/for-responders` (a page people tap from a phone). axe passes the WCAG 2.2 minimum (24 px or spacing) so this is comfort, not a failure. | `app/globals.css` (`.foot a`, `.nav a`), `app/for-responders` | `min-height: 44px; display: inline-flex; align-items: center` on footer, nav and the call-list links. | hs1 (globals.css is lead-only) |
| 5 | Low | Amber vs pale-blue dots differ by size and glow, not shape, and have similar brightness. Hue is the main cue. Text in the key and alt text name both, and the same facts are in the lists, so nobody is blocked. | `lib/ui/map-svg.ts:30-32` | Optional: give amber dots a ring or make them clearly bigger. | hs1 (ui) |
| 6 | Low | The county close-up alt doesn't say how many amber dots there are (the home map alt does). | county page `alt` text | Add "N amber dots" to the alt. | hs1 (ui) |

Not a finding, but noted: `/es` is a 404 (no Spanish route exists); the 404 page has an `h1`, landmarks and the 911 footer.

## BOARD lines to post (tagged by owner)
- LIGHTS ON FIXES — a11y — hs2: ReplayPlayer live region announces every tick while playing (8 in 5 s); make it `aria-live="off"` while playing. Also: reduced-motion button label "Next snapshot"; add peak numbers to the chart's label. (docs/A11Y-AUDIT.md #1–3)
- LIGHTS ON FIXES — a11y — hs1: 44 px tap targets for footer, nav and /for-responders call-list links; optional amber-dot ring and dot count in the county map alt. (docs/A11Y-AUDIT.md #4–6)

## Not done
No screen reader was run (VoiceOver, NVDA); findings 1–3 come from reading the markup and counting DOM changes. No visual PDF print check. Spanish pages don't exist.
