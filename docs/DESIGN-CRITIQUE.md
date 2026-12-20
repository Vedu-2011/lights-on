# Lights On: design critique, round 3 (motion), job 030 lane ui3

How these are made: a fresh subagent sees ONLY the frames (load-0.3 … load-4.0 s + scroll frames at 1440x900) of this site
and of three benchmarks (juanmora.co, two Awwwards Sites of the Day already recorded in `_coord/design/benchmarks/`).
No other context. Scores are 1-10. For "dated" and "AI-made", lower is better.

## Loop 0 (start = round 2 head 14ca484), frames `_coord/design/after/lights-on-r3-start/`

| Area | Score |
|---|---|
| First 5 s motion | 5 |
| Scroll motion | 4 |
| Type | 5 |
| Color / glow | 5 |
| 3D object | 4 |
| Looks dated (low = good) | 5 |
| Looks AI-made (low = good) | 6 |

What the critic found:
- Load: words rise from a mask and the number counts up, then after 1.6 s the page stands still. The 3D only sways.
- Scroll: the 3D is gone after one scroll. The pinned "How it works" swaps a box with a big number; nothing to watch.
  Empty dark space under step 4 and before the footer. No parallax or text fill.
- Type: "HOMES INSIDE TONIGHT'S ALERTS" shouts against "45 CITED"; the sentence under it repeats 45. "HOW IT WORKS" is a
  stock header at hero size. Body copy reads like a docs page.
- Color: amber glow on everything, so it means nothing. Pink/blue/purple bars on the alert boxes read as a dashboard.
  Brown edge vignette looks muddy.
- 3D: the cloud reads as shiny stock spheres; the wire runs behind "ALERTS".
- Template tells: "step / heading / number in a box", two-column "Why I built this / What it can't tell you".
- Bugs: nav capsule has no backing and sits on content; right column empty under the county list.
- Top fixes: carry the 3D into scroll as one idea; make each step change something you can see; fix pacing and empty
  bands; nav backing; glow only for cited homes; drop the brown vignette.

My own pass (impeccable / design-taste / animation review checklists, applied by hand):
- No 2015 skeuomorphic surfaces left from round 1 (no paper, stamps, dashed boxes). The closest are the boxed
  "ops board" alert panels with thick color bars and the black mono strip on the map. Those go in step 2.
- Every load tween already ends by ~2.2 s and reduced motion shows the final state. Keep that.
- There is no preloader, no blur-to-sharp, no motif drawing, no scrubbed text and no tilt. Those are the gaps for step 3-4.

## Loops 1–3 (fresh frames-only judge each time, same prompt, same three benchmarks)

Frames: `_coord/design/after/lights-on-r3-loop1/`, `-loop2/`, `-loop3/` (recorded from `next dev` on :3113 with the Next dev badge hidden by CSS in the recorder, because the disk had 5 GB free and a production build needs 8 GB).

| Score (1–10) | Loop 0 | Loop 1 | Loop 2 | Loop 3 (final) | Goal |
|---|---|---|---|---|---|
| First 5 s motion | 5 | 4 | 5 | 4 | 8+ |
| Scroll motion | 4 | 5 | 5 | 5 | 8+ |
| Type | 5 | 6 | 5 | 5 | 8+ |
| Color / glow | 5 | 6 | 5 | 6 | 8+ |
| 3D object | 4 | 4 | 4 | 4 | 8+ |
| Looks dated (lower is better) | 5 | 5 | 6 | 5 | ≤3 |
| Looks AI-made (lower is better) | 6 | 6 | 7 | 6 | ≤3 |

The goal was not met after the 3-loop limit. Each judge was a new agent, so scores move ±1 between judges for the same work.

What changed per loop:
- Loop 1 (3ad383b): preloader wipe, one CustomEase intro timeline, wire motif under the button, 3D layer fixed to the viewport that follows scroll into the pinned steps and lights cables per step, scrubbed statement, tilt, grain.
- Loop 2 (9908354, ab05470): the 3D waits until the intro is over (WebGL start-up was freezing the headline mid-rise), the preloader lifts with a transform and hides the nav, glow only along the top edge, the lamp glow leaves with the 3D, a smaller second hero line, dots instead of tall color bars, findings scrub in, cables warm up when lit, the sphere cloud removed.
- Loop 3 (8a8f18b): no still image swapped out mid-intro, no glass box over the lit cables, no neon halo on the button, hero sentence in the body face.

What every judge agreed on (not done, ranked for a next round):
1. The 3D model is blockout-level: plain insulators, a flat pole, often cropped. It needs real materials and a full hero framing, arriving by about 1.2 s.
2. The last third (findings, "Why I built this", footer) has no motion. Pin it and count the finding numbers.
3. Blur-in reveals read as dated. Use mask or clip reveals and never leave text caught half-faded.
4. The type uses one condensed voice everywhere. Add a second display face for the statement and step titles, and make the mono labels at least 12px.
5. The NWS alert colors (pink, blue, purple) sit outside the amber palette. They are the official NWS colors, so I kept them on the map.
