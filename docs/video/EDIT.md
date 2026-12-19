# Lights On — demo video edit (hs5, Dec 17, 2026)

File: `~/Hackathons/_data/lightson/video/final/lights-on-demo.mp4` (not in git) — 1080p, 30 fps, H.264 + AAC, **4:07.6**, 34 MB.
Rebuild: `python3 -I docs/video/make-video.py --fill docs/video/fill.txt` (needs ffmpeg + Pillow; add `--calm` for the calm-night order).

## How it was cut
- Title card 3 s, then V01–V13 in order, then end card 5 s with the live link (lights-on-theta.vercel.app).
- Each screen clip is lined up to its voice clip: 0.35 s of quiet, the voice, 0.8 s of quiet. Never faster than 1.25x;
  a clip shorter than its voice holds on its last frame; a longer one is trimmed at the end.
- hs6's clips have long idle stretches, so some use a window (start, length) in `WINDOWS` at the top of make-video.py:
  S02 0–5.5 s · S08 3–32 s · S09 14–38 s · S11 5–34 s · S12 4–36 s · S13a/b/c 9 s / 6 s / 5 s. S13d (hs6's end card) is not used; the end card is made here.
- Captions are burned in at the bottom, one sentence at a time, split by word count across each voice clip (text from VOICEOVER.md).
- Voice is boosted 8 dB with a limiter (mean −18 dB, peak −3 dB).
- Blanks filled in docs/video/fill.txt from what the clips show (King County, WA; 99 / 525 / 138; "7:03 PM Pacific"; lows 41–47;
  Bailey-Boushay House, heat and power plan, Aug 3, 2026, corrected Sep 3, 2026). Voice remade with them (make-voice.py).

## Timings
| Part | Starts | Length | Voice | Screen clip(s) | Clip length | Speed |
|---|---|---|---|---|---|---|
| Title card | 0:00 | 3.0 s | none | card | | |
| V01 | 0:03.0 | 21.1 s | V01.m4a (20.0 s) | S01-home.mp4 | 24.7 s | 1.17x |
| V02 | 0:24.1 | 4.4 s | V02.m4a (2.6 s) | S02-strip.mp4 | 5.5 s | 1.25x |
| V03 | 0:28.5 | 16.2 s | V03.m4a (15.1 s) | S03-oig.mp4 | 18.0 s | 1.11x |
| V04 | 0:44.8 | 23.4 s | V04.m4a (16.1 s) | S04-pick.mp4 | 29.2 s | 1.25x |
| V05 | 1:08.1 | 17.9 s | V05.m4a (16.8 s) | S05-county.mp4 | 16.3 s | 1.00x |
| V06 | 1:26.1 | 11.4 s | V06.m4a (9.7 s) | S06-forecast.mp4 | 14.3 s | 1.25x |
| V07 | 1:37.5 | 12.7 s | V07.m4a (7.2 s) | S07-correction.mp4 | 15.8 s | 1.25x |
| V08 | 1:50.2 | 23.6 s | V08.m4a (22.4 s) | S08-home.mp4 | 29.0 s | 1.23x |
| V09 | 2:13.8 | 18.5 s | V09.m4a (17.1 s) | S09-calllist.mp4 | 23.1 s | 1.25x |
| V10 | 2:32.3 | 23.1 s | V10.m4a (22.0 s) | S10-storm.mp4 | 16.6 s | 1.00x |
| V11 | 2:55.4 | 23.2 s | V11.m4a (22.0 s) | S11-findings.mp4 | 29.0 s | 1.25x |
| V12 | 3:18.6 | 25.6 s | V12.m4a (22.2 s) | S12-method.mp4 | 32.0 s | 1.25x |
| V13 | 3:44.2 | 18.4 s | V13.m4a (17.2 s) | S13a-mobile.mp4, S13b-developers.mp4, S13c-headline.mp4 | 20.0 s | 1.09x |
| End card | 4:02.6 | 5.0 s | none | card | | |

TOTAL 4:07.6  ->  /Users/mellamputi_vedhanth/Hackathons/_data/lightson/video/final/lights-on-demo.mp4

## Checked
- Looked at 1 frame every 20 s (12 frames) plus the title and end card: captions readable, nothing cut off, cards correct.
- Total is inside 3:30–4:45.

## Not checked / for Vedhanth
- Not watched start to finish with sound (headless). Frames only. The voice is Samantha (AI voice) — his rule is to ask first; the Devpost line is in docs/DEVPOST-NOTES.md.
- Clips were recorded at 7:03–7:21 PM, so the strip time differs between clips; the voice says 7:03 PM (S01/S04). Re-record + rerun if he wants one time.
- V10 says 48 homes (from docs/FACTS.md); the Uri clip's Texas box shows different counts as the replay plays — check the last frame matches before submitting.
- V13 (fixed Dec 18, docs/SCRIPT.md v6): now says Claude Code wrote nearly all the code and Codex wrote some of the early pipeline and replay code. The cut video (v4) still has the old audio line until it is re-cut from SCRIPT v6.
- Caption boxes sit over the bottom of the page; fine here, move up in make-video.py (`y1`) if a clip has text there.
