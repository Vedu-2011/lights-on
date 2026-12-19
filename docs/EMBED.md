# Embed the county card (Lights On)

A small card for one county: how many nursing homes are inside tonight's winter alert, how many were cited for
emergency power or supplies, and a link to the full list. Emergency managers can put it on a county page.

## Copy and paste

```html
<iframe
  src="https://lights-on-theta.vercel.app/embed/county/53033"
  title="Lights On: nursing homes in King County, Washington"
  width="100%" height="300" style="max-width:520px;border:0" loading="lazy"></iframe>
```

Change `53033` to your county's 5-digit FIPS code (state 2 digits + county 3 digits; find yours on the
[Census list](https://www.census.gov/library/reference/code-lists/ansi.html)).

## Options

- `?theme=light` or `?theme=dark` forces a look. With no option the card follows the visitor's light/dark setting.
- Height: 300 px fits the card in a normal-width column. Raise it (try 360) for a narrow phone column or if your page zooms text.

## What it does and does not do

- Safe to embed anywhere: the page sends `Content-Security-Policy: frame-ancestors *`, sets no cookies, has no scripts and no trackers.
- Alert data is live NWS, cached 5 minutes. If NWS is down it says so instead of guessing.
- "Cited" means cited for emergency power (E0041) or emergency supplies (E0015) in the last 3 years, same as everywhere on the site.
  A citation is not a verdict on who is safe.
- An unknown county code shows a small "County not found" card (HTTP 404).
- Data: CMS Care Compare / Health Deficiencies, NWS alerts API. Credits are in docs/CREDITS.md.
