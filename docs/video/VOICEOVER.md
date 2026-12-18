# Lights On — voiceover text (for an AI voice, or to read yourself)

> **OLD SCRIPT (v4/v5, 13 clips).** The final video follows docs/SCRIPT.md v6 (9 rows). These 13 clips and docs/video/SHOTLIST.md match the cut
> draft video only. Only V13 below was corrected (builder wording). Make new clips from SCRIPT.md v6 before re-cutting.

**Can I use an AI voice?** What I read (Hackstead overview, Dec 17, quoted in docs/JUDGES.md): "You can use libraries, APIs, and AI
tools, but the project has to be yours. In your description, state what tools you used and what you wrote yourself." The overview
says nothing about voiceovers ("A screen recording is fine."). I could NOT read the Rules tab (Cloudflare check). So an AI voice
looks allowed **if the Devpost text says so** — the line to add is in docs/DEVPOST-NOTES.md ("AI voice?").
**Vedhanth decides** (his rule: ask before any AI voice; at DSH the AI voice sounded bad and he used his own). The words below are
the same either way.

## How to use this file
1. On recording day, fill every 🔄 slot with the number on the live site (same box as docs/SCRIPT.md). Write numbers the way they
   should be said (e.g. "12,046" is fine; times as "7:40 PM Pacific").
2. Make one audio clip per segment (V01–V13). Paste only the text inside the quote block. `[pause]` = leave about half a second.
3. Record the screen clips in docs/video/SHOTLIST.md (S01–S13 match V01–V13).
4. In the editor, start each audio clip at its **Start** time. If a clip is shorter than its slot, the screen keeps playing; if
   longer, trim the screen clip's idle part, never the words.
5. Don't speed the voice up past 1.05×. Pick a calm voice speed: the times assume about 130 words a minute. A faster voice just
   leaves a little more quiet screen time at the end of each clip, which is fine. If the total is over 4:30, drop V06 first.

## Pronunciation for an AI voice
- "CMS" → letters: C. M. S. (most voices do this; if not, type "C M S").
- "Care Compare" → normal words. "Codex" → CODE-ex.
- "Vedhanth" → AI voices may say it wrong. Best: record V02 yourself, or type it the way you say it and listen first.
- "Uri" → YOU-ree. If the voice says "Uh-ree", type "Yoo-ree".
- Degrees: write "12 degrees", not "12°F".

## Segments

| ID | Start | Slot | Words | Screen (SHOTLIST) |
|---|---|---|---|---|
| V01 | 0:00 | 22 s | 42 | S01 hook |
| V02 | 0:22 | 5 s | 7 | S02 intro |
| V03 | 0:27 | 20 s | 39 | S03 why |
| V04 | 0:47 | 18 s | 33 | S04 tonight |
| V05 | 1:05 | 22 s | 43 | S05 county |
| V06 | 1:27 | 14 s | 25 | S06 forecast |
| V07 | 1:41 | 10 s | 17 | S07 intro |
| V08 | 1:51 | 26 s | 52 | S08 one home |
| V09 | 2:17 | 21 s | 41 | S09 call list |
| V10 | 2:38 | 26 s | 52 | S10 uri replay |
| V11 | 3:04 | 29 s | 58 | S11 what the data shows |
| V12 | 3:33 | 25 s | 49 | S12 honest + proof |
| V13 | 3:58 | 23 s | 45 | S13 how + close |
| | **end 4:21** | | **503** | without V06: 4:07 |

**V01 — 0:00**
> In 2021, a winter storm knocked out power at 118 nursing homes in Texas. [pause] Right now, 🔄[N] counties are under a winter alert. Inside them are 🔄[M] nursing homes, and 🔄[K] were cited by inspectors for problems with emergency power or supplies.

**V02 — 0:22**
> I'm Vedhanth, and this is Lights On.

**V03 — 0:27**
> A federal audit estimated that about 7 in 10 US nursing homes don't have reliable emergency power. [pause] Inspectors write these problems down, and it's public. But nothing I could find connects it to tonight's weather. So I built it.

**V04 — 0:47**
> The storm alerts are live from the National Weather Service, as of 🔄[time]. The citations come from CMS, the agency that inspects nursing homes, from their December 2nd data. [pause] I'll open 🔄[county name].

**V05 — 1:05**
> Here's every nursing home in 🔄[county name], in the order to check first. Cited homes with no correction date listed come first, then other power problems with no date, then other cited homes. [pause] Each row shows the one citation that put it there.

**V06 — 1:27** (skip if the forecast line isn't on the county page, or says it's unavailable)
> And here's tonight's forecast from the Weather Service: 🔄[lows of X to Y degrees]. Who was cited, and how cold it gets, on one screen.

**V07 — 1:41**
> Notice the words. It says "cited for", not "unsafe". And "no correction date listed", not "never fixed".

**V08 — 1:51**
> I'll open one. 🔄[home name] was cited for 🔄[tag in plain words] on 🔄[date], and CMS lists it as 🔄[corrected on date / no correction date listed]. [pause] Below are questions to ask before the storm, like: is your generator tested and fueled, and does it run the heat, or only the lights?

**V09 — 2:17**
> For responders, every county has a call list: every home with a power or emergency-supply citation, with its beds, residents, phone number, and a blank column for notes. [pause] Print it, or download a spreadsheet. When the power's out, paper still works.

**V10 — 2:38**
> On a calm night, the demo still works. This is Winter Storm Uri, six hours at a time. All 254 Texas counties had a Winter Storm Warning. Today, 🔄[48] nursing homes in them are cited for emergency power or supplies. [pause] That's today's data on Uri's map, not what inspectors knew in 2021.

**V11 — 3:04**
> I also looked at the whole country. 240 nursing homes were cited for emergency power or supplies on two or more different days. [pause] And the state matters. In Nevada, 46 of 65 homes were cited. Nationwide, it's about 1 in 9. That gap may come from how each state's inspectors write things up. The data can't tell which.

**V12 — 3:33**
> A 2026 study of Hurricane Michael found emergency-planning citations didn't predict how residents did. So Lights On doesn't predict anything. A citation is a reason to call and ask. [pause] To test my data, a script looked up 130 homes on Medicare's Care Compare site. All 203 power citations matched.

**V13 — 3:58**
> I picked the problem, the data and the rules. Claude Code wrote nearly all the code, and Codex wrote some of the early pipeline and replay code, while I directed them. [pause] Other apps can use this data too, through a free API. Lights On: when the storm comes, know who to call first.

## Calm-night version (0 winter alerts that day)
Open on Uri instead, so the hook still has numbers. Order: V01-calm → V02 → V03 → V10-calm → V05 → V07 → V08 → V09 → V11 → V12 → V13
(V04 and V06 are dropped). Do V05/V07/V08/V09 on a Texas county from the Uri replay (click it on the Uri map or search it).

**V01-calm — 0:00 (23 s slot, 44 words)**
> In 2021, a winter storm knocked out power at 118 nursing homes in Texas. [pause] Tonight is calm: no winter alerts right now, and the page says so. So I'll show you that storm, with today's inspection data. I'm opening one Texas county from it.

**V10-calm — right after V03 (17 s slot, 32 words)**
> This is Winter Storm Uri, six hours at a time. All 254 Texas counties had a Winter Storm Warning. Today, 🔄[48] nursing homes in them are cited for emergency power or supplies.

Then V05 says the Texas county's name. Timing: V01-calm 23 s + V02 5 + V03 20 + V10-calm 17 + V05 22 + V07 10 + V08 26 + V09 21 +
V11 29 + V12 25 + V13 23 = **3:41** of slots; with the click to the county and a 3 s hold on the Uri box it lands at about 3:46, inside 3–5 minutes.
(The 2021-vs-today box on the Uri page is on screen during V10-calm; hold it 3 s.)

## Every fact here
Same as docs/SCRIPT.md "Fixed numbers" (sources in docs/FACTS.md). Don't add a fact that isn't there.
