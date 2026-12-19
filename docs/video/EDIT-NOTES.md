# EDIT-NOTES — Lights On final video (Dec 19, 2026)

Output: `~/Hackathons/_data/lightson/video/final/lights-on-final.mp4` · 1920x1080 · 30 fps · 3:20.0 · built by `docs/video/make-final.py` (voice: `make-voice-v6.py` + `fill-final.txt`).

- Voice: macOS built-in voice (Samantha), generated from SCRIPT.md v6 rows 1–9. Live numbers filled in: 221 counties, 221 homes, 29 cited (NWS strip read Sat Dec 19, 11:29 AM PT); Yakima County, WA; Sunnyside Healthcare Center (CMS 505226), E0015, Nov 25, 2025, "CMS lists it as corrected on Dec 15, 2025"; 48 homes cited in Texas for Uri.
- Screen: all number-sensitive beats re-recorded from production on Dec 19, 11:34–11:45 AM PT (`final/rec/clips`). Two beats come from the Dec 18 clips because they show no live numbers: B01b (OIG page) and B08b (the two quote/credit cards).
- Captions: burned in (Pillow PNGs), one sentence at a time, snapped to the pauses in the voice. No drawtext in this ffmpeg, so no boxes with hairline borders.
- Title card (0:00–0:04.5): "1,637 of 14,681" big, slow zoom. Call-list callout over the "Print a call list" button at about 0:34. End card with https://lights-on-theta.vercel.app.
- Music: a quiet pad synthesized with ffmpeg sine tones at -27 dB. No outside audio, so nothing to license (noted in docs/CREDITS.md).
- Speed: no clip plays faster than 1.25x; slow-downs to 0.7x; a short clip holds on its last frame.

## Beat → clip → time

| Beat | Starts | Length | Voice | Screen windows (clip @ start +length) | Speed |
|---|---|---|---|---|---|
| Title card | 0:00.0 | 4.5 s | none | big headline card, slow zoom | |
| Row 1 | 0:04.5 | 25.2 s | R01 (24.3 s) | B01b_hook-oig @1.6s +6.4s; B01a_hook-home @0.4s +9.6s; B01a_hook-home @10.5s +8.8s | 0.98x |
| Row 2 | 0:29.7 | 14.5 s | R02 (13.6 s) | B02_intro-strip @1s +5.2s; B04_calllist @1.2s +4.4s; B02_intro-strip @14.2s +4.6s | 0.98x |
| Row 3 | 0:44.1 | 28.9 s | R03 (28.0 s) | B03a_county @4.2s +9.6s; B03b_home @0.2s +19s | 0.98x |
| Row 4 | 1:13.0 | 10.9 s | R04 (10.0 s) | B04_calllist @6.4s +13.8s | 1.25x |
| Row 5 | 1:23.9 | 31.2 s | R05 (30.3 s) | B05a_uri-replay @3.2s +4.5s; B05a_uri-replay @12.2s +3.5s; B05a_uri-replay @28s +5s; B05b_uri-outages @4.6s +5.4s; B05b_uri-outages @11s +7s; B05b_uri-outages @19s +5s | 0.97x |
| Row 6 | 1:55.2 | 20.9 s | R06 (20.0 s) | B06a_research-validation @0.8s +16.5s; B06b_dataset-download @4s +4.5s | 1.00x |
| Row 7 | 2:16.1 | 17.8 s | R07 (16.9 s) | B07a_findings-home @1.2s +5s; B07b_findings-research @3s +9.5s | 0.81x |
| Row 8 | 2:33.9 | 21.6 s | R08 (16.0 s) | B08a_limits @2s +10.2s; then B08b_cards (cards, no voice) | 0.70x |
| Row 9 | 2:55.5 | 19.2 s | R09 (18.3 s) | B09a_close-mobile @0.2s +7.6s; B09b_close-developers @0.4s +5.4s; B09c_close-headline @0.2s +6s | 0.99x |
| End card | 3:14.7 | 5.0 s | none | live URL card | |

TOTAL 3:20.0  ->  /Users/mellamputi_vedhanth/Hackathons/_data/lightson/video/final/lights-on-final.mp4

