# Lights On — AI voiceover clips (hs5, Dec 17, 2026)

## Is an AI voice allowed? (rule I read, quoted in docs/JUDGES.md)
> Everything must be built during the hackathon. You can use libraries, APIs, and AI tools, but the project has to be yours.
> In your description, state what tools you used and what you wrote yourself.

The overview says nothing about voiceovers; it only says "A screen recording is fine." The Rules tab couldn't be read (Cloudflare).
So an AI voice looks allowed **if the Devpost text says so** (line in docs/DEVPOST-NOTES.md, "AI voice?").
**Vedhanth decides** — his rule is to ask before using an AI voice. These clips are ready if he says yes; the text is the same if he records it himself.

## Where the clips are
`~/Hackathons/_data/lightson/video/voice/` (not in git). One `.m4a` per segment in docs/video/VOICEOVER.md.
`*.DRAFT.m4a` = a 🔄 live-number slot is still empty (the voice says "blank" there) — use them for timing only.
`old-<date-time>-*.m4a` = every earlier version (moved aside each run, never deleted).

## Voice
- **Samantha (en_US), 140 words a minute**, the Mac's built-in `say`. No Premium or Enhanced English voice is installed on this
  MacBook (`say -v '?'` lists only the standard ones), and a runner can't download one. Samantha is the most natural US voice
  that is installed; the newer Eddy/Flo/Reed/Sandy/Shelley voices sound more robotic.
- Better voice, free: System Settings → Accessibility → Read & Speak (Spoken Content) → System voice → Manage Voices →
  English → download **Ava (Premium)** or **Zoe (Premium)**. Then rerun with `--voice "Ava (Premium)"`.
- Said differently on purpose: CMS → "C M S", Uri → "Yoo-ree", Codex → "Code-ex". `[pause]` = half a second of quiet.
- "Vedhanth" in V02 may come out wrong — listen first; best is to record V02 yourself (2.5 s).

## Durations (Samantha, 140 wpm) — every clip fits inside its slot
| Clip | Seconds | Slot | Final? |
|---|---|---|---|
| V01 | 17.7 | 22 s | DRAFT — needs [N] [M] [K] |
| V02 | 2.5 | 5 s | yes |
| V03 | 15.0 | 20 s | yes |
| V04 | 13.3 | 18 s | DRAFT — needs [time] [county name] |
| V05 | 15.3 | 22 s | DRAFT — needs [county name] |
| V06 | 7.5 | 14 s | DRAFT — needs the forecast lows |
| V07 | 7.1 | 10 s | yes |
| V08 | 14.7 | 26 s | DRAFT — needs home, tag, date, correction |
| V09 | 17.0 | 21 s | yes |
| V10 | 21.8 | 26 s | yes (48 from docs/FACTS.md) |
| V11 | 21.9 | 29 s | yes |
| V12 | 22.1 | 25 s | yes |
| V13 | 17.1 | 23 s | yes |
| V01-calm | 18.2 | 23 s | yes |
| V10-calm | 13.0 | 17 s | yes |

Drafts will get a little longer once the blanks become real words (a county name or date adds about 1 s), still inside the slot.
Total speech ≈ 3:13 of the 4:21 slots, so there is quiet screen time between clips; keep the Start times from VOICEOVER.md.

## Recording day (about 2 minutes)
1. Open the live site, write the numbers into `docs/video/fill.txt` (remove the `#` on each line you fill).
2. `python3 -I docs/video/make-voice.py --fill docs/video/fill.txt` (add `--voice "Ava (Premium)"` if installed).
   It prints a fresh duration table; every clip should say "yes".
