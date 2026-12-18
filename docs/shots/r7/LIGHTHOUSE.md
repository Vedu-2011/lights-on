# Lighthouse mobile — r7 (hs1, Dec 17, 2026 ~7:42 PM PT)
Lighthouse 12, default mobile (simulated slow 4G, 4x CPU), `next build && next start -p 3020`, branch feat/hs1-r7.

| Page | Perf | A11y | Best practices | LCP | TBT |
|---|---|---|---|---|---|
| / | 96 | 100 | 100 | 2.8 s | 20 ms |
| /county/53033 | 95 | 100 | 100 | 3.0 s | 40 ms |
| /home/505476 | 91 | 100 | 100 | 3.5 s | 60 ms |

Note: the first run (7:35 PM) was made while the MacBook's load average was ~110 (other lanes building). Lighthouse's
CPU benchmark was 61–270 instead of the usual ~1500, so it scored 67 / 63 / 57, all from blocking time. The run in
the table was made after the load fell (benchmark 700–1700). /home's real paint is ~0.2 s. Its 3.5 s simulated LCP comes
from Lighthouse counting the JS chunks loaded before that paint (react-dom is the biggest). The app's own client JS is small.
