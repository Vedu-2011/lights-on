# Lights On starter notebook

`lights-on-starter.ipynb` is a Python notebook for researchers. It downloads the free Lights On files (no account, no key), repeats the numbers on the site, and has a cell where you ask your own question.

Data version: CMS release **2026-12-02** (dataset version 2026-12-02.2). Column list: [`docs/DATA-DICTIONARY.md`](../docs/DATA-DICTIONARY.md).

## What is in it

1. **Download.** Homes (`/research/dataset`), citations (`/research/dataset/citations`) and the storm exposure files. The site has no single exposure CSV, so the notebook flattens the free JSON API (`/api/v1/storm/elliott-2022` and `/api/v1/storm/uri-2021`) into `data/exposure_<storm>.csv`.
2. **Headline numbers.** 1,637 of 14,681 homes cited for emergency power or supplies (tags E0041 or E0015); 6,919 homes with any power or heat citation; 65 citation rows with no correction date listed.
3. **Inside the same state.** Winter counties (3 or more alert names in the Winter Storm Elliott replay) against other counties, 19 states, Mantel-Haenszel rate ratio 1.43 (1.22 to 1.69), higher in 9 states, lower in 6, equal in 4. Not a cause.
4. **Winter Storm Uri and EAGLE-I.** 23 of the 26 Texas counties under a winter warning with a cited home had 10% or more of customers out at the worst moment (in 5 of the 23 the count is bigger than the modeled total).
5. **One map** of cited homes.
6. **Try your own question.** Change `STATE`, `TAGS` and the other switches.
7. **A check cell** that says how many of the 20 expected numbers matched. A newer CMS release changes the numbers; update the `EXPECTED` block if you use one.

## Run it

Python 3.10 or newer.

```bash
cd notebooks
python3 -m venv .venv
.venv/bin/pip install pandas numpy matplotlib jupyterlab ipykernel
.venv/bin/jupyter lab lights-on-starter.ipynb
```

The first run saves the downloads in `notebooks/data/` so the next run works offline. To use your own copy of the site, change `BASE` in the first code cell. To re-run it from the command line and save the outputs:

```bash
.venv/bin/jupyter nbconvert --to notebook --execute --inplace lights-on-starter.ipynb
```

The `.venv/` and `data/` folders are not committed (see `.gitignore` here).

## Words, and what this does not show

- **Cited** = CMS lists the home with tag E0041 or E0015 on an inspection from 2023-12-02 through 2026-12-02. **Any power or heat citation** is a bigger count that includes generator tests, wiring, the alarm panel and heat. Never call the second one "cited" on its own.
- **No correction date listed** = the CMS date column is blank. It does not mean the problem is still there.
- A citation says an inspector wrote it down. It does not say anyone was hurt. The site does not predict anything and the notebook does not either.
- The saved copy of the notebook prints no home names, addresses or phone numbers. The files you download have CMS's names; only the downloads on your own computer show them.

## Credits

The Lights On dataset, CMS Nursing Home files, National Weather Service alerts and EAGLE-I outage data (ORNL, Brelsford et al. 2024, doi:10.1038/s41597-024-03095-5, CC BY 4.0). How to cite: see the last cell of the notebook and `docs/DATA-DICTIONARY.md`.
