# METHOD-LIMITS — text for /method and /research (hs5, round 9, Dec 18, 2026)

Answers JUDGES-PROF fixes #8, #9 and #10. hs5 does not own `app/method/`, `app/research/` or `components/`, so this file is the
text to place. hs2 places it. Every number below is traced to the file named next to it. "pending" means a number another lane is
still working on (hs6 round 9, `d9-hs6-within-state.md`, VALIDATION-3). Do not fill a pending number in from memory.

## 1. "What this can't tell you" — the list (fix #8)

Use this heading and list on both pages. It replaces the shorter list in `app/method/page.tsx` ("What this cannot tell you",
line 236). Keep the five items already there; they are repeated here in the same words so the page can swap the whole list.

**What this can't tell you**

1. **A citation is not a prediction.** It says an inspector wrote something up. A 2026 study of Hurricane Michael (Festa et al.,
   BMJ Public Health, 294 nursing homes) found no emergency-preparedness citation predicted worse outcomes for residents after the
   storm. Source: `docs/FACTS.md` F3.
2. **"No correction date listed" is not "not fixed."** It only means CMS shows no date. (Already on the page.)
3. **Homes that closed are not here.** CMS's Provider Information file lists only homes that are open now (14,681 homes, release
   Dec 2, 2026), and every one of the 618,333 citation rows belongs to a home in that file. So a home that closed or lost its CMS
   certification in the last three years, and any citation it had, dropped out before this site saw the data. This site cannot say how many homes that is.
   Source: `docs/DATA-NOTES.md` ("Closed or terminated homes", line 277). *Filled (hs6 VALIDATION-3 2c, Dec 18):* 0 of 14,620 distinct
   CCNs in the health file and 0 of 13,904 in the fire-safety file are missing from the provider file, and 0 rows disagree on state. So
   CMS has already dropped closed homes and homes that changed CCN; how many it dropped is unknown from these files (it needs an older
   release). The cited counts are a floor.
4. **Inspection timing is uneven.** The window is 3 years (Dec 2, 2023 to Dec 2, 2026). A home inspected twice in that window had two
   chances to be cited. A home inspected once had one. Counts here do not adjust for that. *Filled (hs6 VALIDATION-3 2b; hs2 recount
   from the raw provider file, Dec 18):* 2,574 homes (17.5%) had 1 standard health survey in the window, 11,821 (80.5%) had 2 (CMS lists
   only two dates, so "2" means 2 or more) and 286 (1.9%) had none. Cited: 5.7% with 1 vs 12.6% with 2. Fire-safety survey days (where
   E0041/E0015 are written; lower bounds): 5.8% cited with 1 day, 12.3% with 2, 21.0% with 3 or more.
   What is already counted: 1,719 homes had the same power or heat tag in two or more CMS inspection cycles (`docs/DATA-NOTES.md`, line 72).
5. **E tags and K tags are different kinds of rules.** E0041 and E0015 come from the federal emergency-preparedness rule (42 CFR
   483.73). The K tags (K0911, K0916, K0918) come from the Life Safety Code, the fire and building code. The emergency rule itself sends
   generator testing to the Life Safety Code (483.73(e)(2)), so one generator problem can be written up under either kind. The site
   counts "cited" as E0041 or E0015 only (1,637 homes) and gives the bigger any-tag number its own name (6,919 homes). Do not add
   them. Source: `docs/FACTS.md` F4, F5; `docs/DATA-NOTES.md`, lines 17–19 and 238.
6. **When the E tags started.** *Filled (hs6 VALIDATION-3 2a, sources opened by hs6 and by hs2 on Dec 18):* the rule (81 FR 63860,
   Sept 16, 2016) "must be implemented by November 15, 2017"; CMS memo S&C 17-29-ALL (June 2, 2017) sent the advance copy of SOM
   Appendix Z with both tags and says surveying "does not begin before November 15, 2017". The first E0041/E0015 row in the CMS
   fire-safety file is a survey on 2018-01-04. Guidance was reworded in 2019 (Rev. 186) and 2021 (Rev. 204). Rows per year rise a lot in
   2023–24; the site's window (Dec 2, 2023 to Dec 2, 2026) is all in the later period and is not compared with earlier years.
7. **States write these up differently.** The share of homes cited runs from 0 in some states to 70.8% in Nevada (46 of 65). A low
   number can mean fewer problems or a different habit of writing them up. This site cannot tell which, so compare homes inside one state.
   (Already on the page.) Source: `docs/DEVPOST.md`, "What the data shows"; `components/method/numbers.ts`. *Filled (hs6 VALIDATION-3 part 1; planner decision Dec 18 noon — this replaces the pooled "12.8% vs 10.1%"
   everywhere):* "Inside the same state, homes in counties with 3+ kinds of winter alerts were cited about 1.4 times as often as other
   homes in that state (19 states compared). The direction was not the same everywhere: higher in 9 states, lower in 6." 95% range
   1.22–1.69 (county-cluster bootstrap 1.12–1.81); 4 states had 0 cited in both groups. "This does not show that cold weather causes
   citations." Source: hs6 VALIDATION-3.md (scratch folder `_data/lightson/work/hs6`, not in the repo); shown in `components/research/within-state.ts`.
8. **Alerts are not outages.** A warning says bad weather is forecast. It does not say the power went out. *Updated Dec 18:* real outage
   counts (EAGLE-I, by county) are now on the Uri 2021 and Elliott 2022 replays only (hs4), not for tonight's alerts.
9. **Replays put today's citations on old storms.** They are not what anyone knew in 2021 or 2022. (Already on the page.)
10. **One release, one snapshot.** All numbers are from the CMS release of Dec 2, 2026, and CMS updates about every two months. A home may
    have fixed things since. (Already on the page.)

## 2. One question, stated before it is tested

Put this under the list as "One question a study could answer, written down before anyone runs it."

> **Question.** Inside one state, do counties where a bigger share of nursing homes were cited for E0041 or E0015 also have more
> customers without power in the same winter storm?
>
> **My guess, written Dec 18, 2026, before any outage data is joined:** no clear link. A citation does not predict how a home does in
> a storm (the Michael study), and an outage is the grid's trouble, not the home's.
>
> **I will count the guess as wrong if** the link is positive in most of the states that have enough counties, with the range around the
> estimate staying above zero.
>
> **Status: not run.** It needs the EAGLE-I county outage counts (hs4 is adding them). It can say nothing about one home, and it
> cannot say whether a citation matters for a resident, because no resident outcomes are in these files.

Why this question and not "do cited homes do worse?": that one needs resident outcomes (deaths, hospital transfers), which the three
CMS files do not have. It also cannot be run on Uri (Feb 2021), because the citations here are from Dec 2023 to Dec 2026, after the
storm. The county question uses only what is, or soon will be, in hand.

## 3. State table — decision (fix #9)

**Decision: sort the state table alphabetically by default, and keep the caption saying what the share is.** Not "bold note only."

Why:
- The table sits inside a collapsed `<details>` under the words "highest first". The first row a reader sees is Nevada at 70.8%. That
  row is a headline someone can copy ("Nevada is the worst state"). A bold note above a table that starts with the worst-looking row is
  easy to skip. Alphabetical order puts no state first because of its number.
- The spread (lowest to highest) is already in the sentence above the table, with the warning to compare inside one state. Nothing is
  hidden by sorting A to Z, and the Share column can still be read down.
- Cost: one sort and one test line. No new copy to keep true.

What hs2 changes (all in hs2's folders):
1. `components/method/numbers.ts:65–67`: `allStates` sort by `a.name.localeCompare(b.name)` (the "Whole country" row stays last). `states` (the
   50-or-more-home list that feeds `low` and `high`) must keep sorting by share, so build it from a share-sorted copy:
   `const byShare = [...allStates].sort((a, b) => b.pct - a.pct || a.name.localeCompare(b.name)); const states = byShare.filter(...).reverse();`
2. `app/method/page.tsx:149` (summary) and `:152` (caption): summary → "Every state's share, A to Z". Caption → "Homes cited for E0041 or E0015 out of all homes
   in the CMS file, by state. This shows how inspectors in each state write these tags, not which state is worse."
3. `tests/hs2/method-numbers.test.ts:27–28` (the test title says "highest first") and the doc comment at `components/method/numbers.ts:27` ("highest share first"): the test must become "A to Z": assert
   `allStates[i].name.localeCompare(allStates[i-1].name) >= 0`. (Keep the sum-of-homes check.)

Leftover risk, not changed here: the sentence above the table still names the lowest and highest state ("from 0% in X to 70.8% in
Nevada"), and DEVPOST.md names Nevada once. Both sit next to "compare inside one state" / "I don't rank states," so I left them.

## 4. METHOD-DRAFT.md (fix #10)

`docs/METHOD-DRAFT.md` is marked ARCHIVED at the top (done in this round). The live `/method` page (`app/method/page.tsx`) is the
source. The draft's group list ("6 / 1,719 / 5 / 1,060 / 4,129") is out of date against the page's own `n.tiers`, and its alert
count (91 counties) is a Dec 17 12:48 PM figure, not a current one.

## 5. Dated figures — the alert-count ledger (fix #10)

County counts differ across docs because the NWS feed changed during the day. Each is right for its own time. Quote one only with its time.

| Counties under a winter alert | Feed time | Where it is written |
|---:|---|---|
| 91 | Dec 17, 2026 12:48 PM PST | `docs/FACTS.md` C "Live alerts"; archived `docs/METHOD-DRAFT.md` |
| 94 | Dec 17, 2026 1:13 PM PST and 2:03 PM PST (22:03:40 UTC) | `docs/PROOF.md`, "Live alerts" |
| 102 | Dec 17, 2026 3:21 PM PST | `docs/JUDGES-ROUND1.md`, point 3 (page footer) |
| 92 | Dec 17, 2026, time not recorded (text read from the home map's alt text) | `docs/A11Y-AUDIT.md` |
| 99 | Dec 17, 2026 7:03 PM PST (Dec 18 03:03:44 UTC) | `docs/PROOF.md`, "Inside the warning area" table; `docs/JUDGES-ROUND3.md` (03:11:45 UTC) |

Same feed, same night: the 525 homes / 104 inside / 421 county-only row is the 7:03 PM PST feed (99 counties). Any "94 counties" is
the 1:13 or 2:03 PM feed. The number of homes under an alert is not stable either, so never mix a county count from one time with a
home count from another.
Not in this ledger: the numbers on the live site. They are read from the live feed each time and show their own time.

## 6. Check list for hs2 when placing this

- [x] /method list replaced by section 1 (items 1–10); items 3, 4, 6 and the within-state line filled from VALIDATION-3 (hs2, Dec 18,
      `components/research/Limits.tsx` + `components/research/within-state.ts`).
- [ ] Section 2 box on /research under the limits.
- [ ] State table: section 3.
- [ ] No "unsafe" or "dangerous". Words used: "cited for", "CMS lists", "no correction date listed".
