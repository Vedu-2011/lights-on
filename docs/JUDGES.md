# Hackstead: Winterfest — live rules, judges and what they reward

Read by hs5 (Claude Code) on **Thu Dec 17, 2026, about 1:25 PM PT**, in a real Chrome tab.
Older planner notes (Dec 6) are replaced by this file. Anything marked NOT READ was not opened, so don't quote it.

## What I could open
| Page | Result |
|---|---|
| https://hackstead.devpost.com/ (overview) | READ in full. Quotes below are copied from it. |
| https://hackstead.devpost.com/updates | READ in full. |
| https://hackstead.devpost.com/rules | NOT READ. Cloudflare "Performing security verification" page every time (3 tries, 2 browser profiles). Plain curl got HTTP 403. |
| Project gallery | NOT READ (Cloudflare check). |

**Before submit, Vedhanth should open the Rules tab himself** (it needs a human check) and look for anything about team size, video
hosting, or AI rules that isn't on the overview.

## Dates
- Deadline (overview header): "Dec 20, 2026 @ 2:00pm PST".
- Update "Submissions due in 4 days!" (posted ~Dec 16): "projects are due on Dec 20, 2026 @ 4:00pm." No time zone given.
  4:00 PM CST = 2:00 PM PST, so this matches the header. **Use 2:00 PM PT Sun Dec 20. Our target stays Sat Dec 19, 2 PM PT.**
- Overview: "You have 14 days to turn an idea into reality." "Develop your project during the 14-day hackathon period."

## What to submit (overview, "Submission Requirements", exact)
> To submit, you need:
> A working project.
> A short demo video (3–5 minutes). A screen recording is fine.
> A link to your code, like a public GitHub repository.
> A link to your app or website.
> A project description explaining what it does, what you used to build it, and what you learned.

The "How It Works" list also says: "A demonstration video showcasing your project. A link to your GitHub repository. A working link
to your website or application."

- Video: **3–5 minutes**. "A screen recording is fine." Nothing on the overview about voiceover, captions or where to host it.
  AI voice: the AI rule below allows AI tools if the description says so (Rules tab not readable, Cloudflare). Text: docs/video/VOICEOVER.md.
  (YouTube unlisted worked for DSH Hacks.) Our script aims for 3:30–4:00 so we're safely inside the window.
- **GitHub repo must be public** by submit time ("public GitHub repository"). Check github.com/Vedu-2011/lights-on visibility.

## AI and "built during the event" (overview, "Important", exact)
> Everything must be built during the hackathon. You can use libraries, APIs, and AI tools, but the project has to be yours.
> In your description, state what tools you used and what you wrote yourself.

The judging text repeats it: "Tell us what you made yourself and what you used tools for." So the Devpost "How I built it"
section must say plainly: Claude Code wrote the code; Vedhanth chose the idea, the data, the rules and checked the results.

## Who can enter (overview, exact)
"Ages 13 to 18 only" · "Students only" · "Team required" · "Companies/professional organizations excluded from participation" ·
"All countries/territories, excluding standard exceptions".
- ⚠️ "Team required" is a Devpost eligibility tag, but the same page says "Team up with other participants or take on the
  challenge solo." Solo looks allowed. Written to NEEDS-VEDHANTH.md so he can confirm in Discord or the Rules tab.

## Theme (overview + update, exact)
> The theme for Hackstead: Winterfest is Winter Emergency Services!
> Your challenge is to create a website or mobile app that helps individuals, communities, and first responders prepare for,
> manage, and respond to winter-related emergencies.

Lights On hits all three groups the theme names: individuals (families looking up a home), communities (ombudsmen), and
first responders (the call list).

## Judging criteria (overview, exact; no weights given)
1. **Creativity** — "How original or surprising is the idea? A fun twist on a simple idea counts, and so does something nobody else made."
2. **Does it work?** — "Can the judges run it or see it working in your demo? A small project that works beats a big one that's broken."
3. **How well you explain it** — "Is your demo video clear, and does your description say what you built, how, and what you learned?
   Tell us what you made yourself and what you used tools for."

## Judges (overview, exact names and titles)
Atharv Ranjan (CEO & Researcher @ Hackstead) · Siddharth Lakshmi Narayanan (CTO & Engineer @ Hackstead) · Sumedha Julakanti
(Financial Officer @ Hackstead) · Shreyas Gandhe (COO @ Hackstead) · Praveenya Sadu (Human Resource Manager @ Hackstead) ·
Krishna Saketh Adimatyam (AI Prompt Engineer @ Hackstead) · Vamsi M (Marketing @ Hackstead) · Sachin Gurjar (AI Researcher and
Founder of quickcommercemap.com) · Nishad Kulkarni (Marketing & Technical @ Hackstead) · Subash Rajaseelan (Chief of Staff &
Builder @ SigIQ.ai).

Mostly teen organizers ("student-led, independent community built for teenage creators"), plus two outside builders. I did not
look up their LinkedIn pages. What that means for us: they're smart but not nursing-home experts. Every term needs a plain
meaning the first time (CMS, citation, NWS alert, county). They'll likely watch many weather apps and kit checklists, so the
opening must show something only we have: a real list of real homes inside a real storm, live.

## Prizes (overview)
1st: $400 cash + 1 year Arcway Pro + certificate + 3 months SigIQ.ai · 2nd: $100 cash + 1 year Arcway Core + certificate ·
3rd: $30 cash + 1 month Arcway Pro + certificate · plus "Join a Hackstead Project", "A Thin Air flight named after your project",
and a free .xyz domain for every team that submits (first 150; "If you're under 18, a parent or guardian needs to register the domain").
(Hackstead/CLAUDE.md said $300 for 1st; the live page says **$400 in cash**.) Page total: "$2,930 in cash", 254 participants.

## Updates page (all posts, Dec 17)
- ~Dec 16: "Submissions due in 4 days!" (quoted above).
- ~Dec 10 and ~Nov 28: "Join the Discord Server!" — updates are posted on Discord too.
- ~Dec 5: "Theme for Hackstead: Winterfest" (same theme text as above).
- Overview: "All important announcements, schedules, deadlines, and updates will be shared through our Devpost page and Discord server."
  → Vedhanth: skim the Discord once before submitting (I can't log in).

## Winning projects from similar teen hackathons
Goal was 3 real winners with URLs I opened. **I could confirm 0 new ones today**: devpost.com search, gallery pages and project
pages all returned HTTP 403 or a Cloudflare human check (2 honest tries, curl and Chrome). I did not list any from memory.
What I can point to, from our own files (not re-opened today):
- **Second Look** (Vedhanth's own, IceHacks "Best AI Hack") — https://devpost.com/software/second-look-uoge01 (URL from
  ~/Hackathons/CLAUDE.md). What worked: one concrete pill-checking moment, a live demo judges could try, plain words.
- **Mini Viking Hacks 1st and 2nd place** (described in ~/Hackathons/CLAUDE.md "What won", no URLs): technical ambition over
  polish; AI doing real work you can watch; money math kept exact; every decision explained in plain English.
Lessons we apply: show it working in the first 15 seconds; one real place and one real home, not a list of features; say what
the code does vs. what you did; show how you checked the numbers.

## Tailoring (kept from the planner's Dec 6 notes, still true)
- The live alerts page works whatever the weather; the Uri replay means the demo is never empty.
- Video 3–5 min with the result in the first 15 s; a "check it yourself" moment; plain words.
