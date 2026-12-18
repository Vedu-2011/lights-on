# Lights On — voiceover text (for an AI voice, or to read yourself)

**Can I use an AI voice?** What I read (Hackstead overview, Dec 17, quoted in docs/JUDGES.md): "You can use libraries, APIs, and AI
tools, but the project has to be yours. In your description, state what tools you used and what you wrote yourself." The overview
says nothing about voiceovers ("A screen recording is fine."). I could NOT read the Rules tab (Cloudflare check). So an AI voice
looks allowed **if the Devpost text says so** — the 🔄 "Voiceover" line in docs/DEVPOST.md "What I did and what AI did" is ready for that.
**Vedhanth decides** (his rule: ask before any AI voice; at DSH the AI voice sounded bad and he used his own). The words below are
the same either way.

## How to use this file
1. On recording day, fill every 🔄 slot with the number on the live site (same box as docs/SCRIPT.md). Write numbers the way they
   should be said (e.g. "1,177" is fine; times as "7:40 PM Pacific").
2. Make one audio clip per segment (V01–V13). Paste only the text inside the quote block. `[pause]` = leave about half a second.
3. Record the screen clips in docs/video/SHOTLIST.md (S01–S13 match V01–V13).
4. In the editor, start each audio clip at its **Start** time. If a clip is shorter than its slot, the screen keeps playing; if
   longer, trim the screen clip's idle part, never the words.
5. Don't speed the voice up past 1.05×. If the total is over 4:30, drop V06 (forecast) first.

## Pronunciation for an AI voice
- "CMS" → letters: C. M. S. (most voices do this; if not, type "C M S").
- "Care Compare" → normal words. "Codex" → CODE-ex.
- "Vedhanth" → AI voices may say it wrong. Best: record V02 yourself, or type it the way you say it and listen first.
- "Uri" → YOU-ree. If the voice says "Uh-ree", type "Yoo-ree".
- Degrees: write "12 degrees", not "12°F".

## Segments

| ID | Start | Slot | Words | Screen (SHOTLIST) |
|---|---|---|---|---|
| V01 | 0:00 | 17 s | 42 | S01 home page headline |
| V02 | 0:17 | 3 s | 7 | S02 logo + data strip |
| V03 | 0:20 | 22 s | 54 | S03 OIG page → home page |
| V04 | 0:42 | 21 s | 44 | S04 strip, map, open county |
| V05 | 1:03 | 25 s | 41 | S05 county page rows |
| V06 | 1:28 | 16 s | 31 | S06 forecast line (skip if not on the page) |
| V07 | 1:44 | 14 s | 18 | S07 status labels |
| V08 | 1:58 | 30 s | 63 | S08 one home |
| V09 | 2:28 | 24 s | 60 | S09 call list + print |
| V10 | 2:52 | 28 s | 70 | S10 Uri replay |
| V11 | 3:20 | 26 s | 66 | S11 two findings (title cards + FINDINGS.md) |
| V12 | 3:46 | 20 s | 49 | S12 method page (proof) |
| V13 | 4:06 | 22 s | 53 | S13 /developers, phone view, URL card |
| | **end 4:28** | | **598** | |

**V01 — 0:00**
> In 2021, a winter storm knocked out power at 118 nursing homes in Texas. [pause] Right now, 🔄[N] counties are under a winter
> alert. Inside them are 🔄[M] nursing homes, and 🔄[K] were cited by inspectors for problems with emergency power
> or heat.

**V02 — 0:17**
> I'm Vedhanth, and this is Lights On.

**V03 — 0:20**
> A federal audit says residents from many of those homes had to be moved out. The same audit
> estimated about 7 in 10 US nursing homes don't have reliable emergency power. [pause] Inspectors write these problems down, and
> it's public, but I couldn't find anything that connects it to tonight's weather. So I built one.

**V04 — 0:42**
> The storm alerts are live from the National Weather Service, as of 🔄[time]. The citations come from CMS, the agency that inspects
> nursing homes. Their newest data is from December 2nd. [pause] Every county under an alert is on the map. I'll open 🔄[county name].

**V05 — 1:03**
> Here's every nursing home in 🔄[county name]. The ones to check first are at the top: homes cited for emergency power or heat with no
> correction date listed, then homes with the same power or heat citation in two or more inspections.

**V06 — 1:28** (skip if the forecast line isn't on the county page, or says it's unavailable)
> And here's tonight's forecast from the Weather Service, near these homes: 🔄[lows of X to Y degrees]. So you see who was cited and
> how cold it will get tonight, on one screen.

**V07 — 1:44**
> Notice the words. It says "cited for", not "unsafe". It says "no correction date listed", not "never fixed".

**V08 — 1:58**
> I'll open one. 🔄[home name] was cited for 🔄[tag in plain words] on 🔄[date]. Here's the rule CMS cited, and CMS lists it as
> 🔄[corrected on date / no correction date listed]. [pause] And here are questions a family or a county worker can ask before the
> storm, like: is your generator tested and fueled, and does it run the heat, or only the
> lights?

**V09 — 2:28**
> For first responders, every county has a call list. One click, and you get every home with a power or heat citation, in the order to check first, with its beds and
> residents, what it was cited for, 🔄[its phone number], and a blank column for notes. Print it, or download a spreadsheet. [pause] When the power's out, paper still
> works.

**V10 — 2:52**
> And if it's a calm night, the demo still works. This is Winter Storm Uri, replayed six hours at a time. All 254 Texas counties
> had a Winter Storm Warning. Today those counties hold 1,177 nursing homes: 🔄[48] cited for emergency power or heat, and
> 🔄[435], counting those 48, with any power or heat citation, including generator tests. [pause] That's today's data on Uri's map, not what
> inspectors knew in 2021.

**V11 — 3:20**
> I also looked at the whole country. 240 nursing homes were cited for emergency power or heat on two or more different days, so
> it came up again. [pause] And the state matters: in Nevada, 46 of 65 homes were cited, but only about 1 in 9 nationwide. That may
> be how each state's inspectors write things up, not just the homes. The data can't tell which.

**V12 — 3:46**
> A 2026 study of Hurricane Michael found emergency-planning citations didn't predict how residents did after the storm. So Lights On
> doesn't predict anything. A citation is a reason to call and ask. [pause] And a script checked 120 homes against Medicare's
> Care Compare site: 203 of 203 power citations matched.

**V13 — 4:06**
> Anyone can use the same data: there's a free public API, and the docs are on the developers page. [pause] I picked the problem,
> the data and the rules. AI coding tools, Claude Code and Codex, wrote the code while I directed them. [pause] Lights On: when the
> storm comes, know who to call first.

## Calm-night version (0 winter alerts that day)
Open on Uri instead, so the hook still has numbers. V01 becomes: "In 2021, a winter storm knocked out power at 118 nursing homes in
Texas. During that storm, every one of Texas's 254 counties had a Winter Storm Warning, and 🔄[48] of the nursing homes in them were
cited in the last 3 years for problems with emergency power or heat. Tonight is calm: no winter alerts right now, and the page says so." Drop V04–V06, play V10
(Uri) next, then do V05/V07/V08/V09 on a Texas county from Uri, then V11–V13. Still inside 3–5 minutes.

## Every fact here
Same as docs/SCRIPT.md "Fixed numbers" (sources in docs/FACTS.md). Don't add a fact that isn't there.
