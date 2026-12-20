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
