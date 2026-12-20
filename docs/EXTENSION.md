# Lights On Chrome extension (companion)

Built Dec 20, 2026 (job d14-hs14). Manifest V3, plain JavaScript, no build step, no remote code, no tracking, no analytics.

## What it does
- **On a Medicare Care Compare nursing home page** a panel is added at the top of the page. It reads one thing from the page: the
  home's 6-character id (CMS CCN) from the address. It asks `GET /api/v1/home/<ccn>` and shows:
  - the E0041 (emergency power) and E0015 (emergency supplies plan) citations in the CMS window: inspection date, tag, and either
    "CMS lists it as corrected on <date>" or "no correction date listed";
  - or "No backup-power citations in Dec 2023–Dec 2026" when there are none (the window comes from the API's `data.cms`);
  - whether the home's county has a winter alert right now (headline, end time, and whether the home is inside the alert area),
    with "saved copy" / "not available" wording when the alerts are not live;
  - a link "Open in Lights On" (`/home/<ccn>`).
  - If the API fails: "Lights On couldn't load this home right now." If the API has no such home: "Lights On has no record of this home."
  - It never says "unsafe" or "dangerous" (a test checks this).
- **Toolbar popup**: tonight's counts from `/api/v1/tonight` (counties under a warning, homes inside the warned areas, how many of them
  are cited, plus the whole-county numbers kept apart and named, and when the alerts were read), one saved county (name or 5-digit id,
  matched against the counties with an alert tonight; stored with `chrome.storage.local`), and a big "Print a call list" button that
  opens `/for-responders?county=<fips>`.

## Care Compare address patterns (not guessed)
The same two patterns the Lights On site already links to (`app/home/[ccn]/page.tsx`, `components/storm/responders.ts`):
- `https://www.medicare.gov/care-compare/details/nursing-home/<ccn>?state=XX`
- `https://www.medicare.gov/care-compare/inspections/nursing-home/<ccn>/fire?state=XX`

Care Compare changes pages without reloading, so the content script checks the address once a second and updates or removes the panel.
**Not confirmed in a live browser** (this job had no logged-in browser on medicare.gov): that Care Compare's own page still uses those
exact paths today, and how its layout reacts to a block inserted at the top of `<body>`. The panel is inserted as a sibling before
Care Compare's app root, inside a shadow root, so it cannot break or be styled by the page. If the pattern changes, only
`parseCcn` in `extension/core.js` needs a new regex.

## Files
`extension/` (manifest.json, core.js, content.js, popup.html/css/js, icons/) · `app/extension/page.tsx` (+ css) ·
`scripts/pack-extension.mjs` → `public/lights-on-extension.zip` (rerun `node scripts/pack-extension.mjs` after any change to
`extension/`) · tests in `tests/hs14/extension*.{test,spec}.ts`.

## Permissions and privacy
`storage` only. Hosts: `https://lights-on-theta.vercel.app/*` and `https://www.medicare.gov/care-compare/*`. No cookies are sent
(`credentials: "omit"`), nothing is written about the visitor anywhere, the panel is built with `textContent` only.

## Tests
- `npx vitest run tests/hs14/extension.test.ts` — id parsing, panel text for cited / none / error / not found / alert states, popup
  logic, manifest permissions, no remote code.
- `npx playwright test -c tests/hs14/playwright.ext.config.ts` — loads the real unpacked extension in Chromium
  (`--load-extension`), a made-up Care Compare page and made-up API answers; checks the panel, SPA page changes, the popup, the saved county.
- `PORT=<port> npx playwright test -c tests/hs14/playwright.config.ts extension-page` — the /extension page (375 + 1440, axe) and the
  footer and /for-responders links. Needs `next start` on that port.
- Screenshots: `docs/screenshots/extension/` (panel-cited, panel-none, popup, page-375, page-1440). The panel and popup shots use
  made-up fixture data (made-up county and home), not real homes.

## Install (also on /extension)
Download the zip, unzip, `chrome://extensions`, Developer mode on, Load unpacked, pick the folder.
