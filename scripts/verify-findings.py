"""Second, separate check of public-data/findings.json.

scripts/findings.ts computes the numbers from the published snapshot (public-data/*).
This script ignores the snapshot's homes and citations and recomputes every number from the
raw CMS CSV files, with its own code, then compares the result to findings.json.

Run:  python3 -I scripts/verify-findings.py
Needs the raw CMS files (DATA_DIR, default ~/Hackathons/_data/lightson/raw) and the SSA/FIPS
county crosswalk (REFERENCE_DIR, default ~/Hackathons/_data/lightson/reference).
"""
import csv
import hashlib
import json
import re
from collections import defaultdict
from fractions import Fraction
from os import environ
from pathlib import Path

HOME = Path.home() / "Hackathons/_data/lightson"
findings = json.loads(Path("public-data/findings.json").read_text())
published = findings["data"]
release = published["release"]
raw = Path(environ.get("DATA_DIR", HOME / "raw")) / release
reference = Path(environ.get("REFERENCE_DIR", HOME / "reference"))
manifest = json.loads((raw / "meta.json").read_text())

# Window = the release date and the same date three years earlier (written here again, not read from the snapshot).
last_day = release
first_day = f"{int(release[:4]) - 3:04d}{release[4:]}"
assert published["window"] == {"from": first_day, "through": last_day}, published["window"]

CITED = {"E0041", "E0015"}
ANY = {"E0041", "E0015", "K0918", "K0911", "K0916"}
HEAT = re.compile(r"\b(heat(ing|ed|er|ers)?|temperatures?)\b", re.I)
WINTER_TYPES = 3


def percent(part, whole):
    # Round half up on integers, one decimal place.
    return 0 if whole == 0 else (part * 2000 + whole) // (2 * whole) / 10


def rows_of(kind):
    entry = next(f for f in manifest["files"] if f["kind"] == kind)
    path = raw / entry["file"]
    with path.open("rb") as handle:
        assert hashlib.file_digest(handle, "sha256").hexdigest() == entry["sha256"], kind
    with path.open(newline="", encoding="utf-8-sig") as handle:
        rows = list(csv.DictReader(handle))
    assert len(rows) == entry["rows"], kind
    return rows


# SSA county code (3 digits, inside a state) -> FIPS county code, from the NBER crosswalk.
ssa_to_fips = {}
with (reference / "ssa_fips_state_county_2026.csv").open(newline="", encoding="utf-8-sig") as handle:
    for row in csv.DictReader(handle):
        if row["ssa_code"] and row["fipscounty"]:
            ssa_to_fips[(row["state"], row["ssa_code"][2:])] = row["fipscounty"]

# Fallback for the few homes whose SSA code is missing from the crosswalk: match the county name to the Census list.
SUFFIX = re.compile(r" (county|borough|census area|city and borough|municipality|parish)$")
name_to_fips = defaultdict(set)
with (reference / "national_county2020.txt").open(newline="", encoding="utf-8-sig") as handle:
    for row in csv.DictReader(handle, delimiter="|"):
        name_to_fips[(row["STATE"], SUFFIX.sub("", row["COUNTYNAME"].lower()))].add(row["STATEFP"] + row["COUNTYFP"])


def county_of(row):
    state = row["State"]
    fips = ssa_to_fips.get((state, row["Provider SSA County Code"].strip().zfill(3)))
    if fips is None:
        found = name_to_fips.get((state, SUFFIX.sub("", row["County/Parish"].strip().lower())), set())
        fips = next(iter(found)) if len(found) == 1 else None
    return fips


CCN = "CMS Certification Number (CCN)"
providers = {}
for row in rows_of("providers"):
    providers[row[CCN]] = {"state": row["State"], "fips": county_of(row)}

# One entry per qualifying citation row: (ccn, tag, survey date, cycle, has correction date)
cites = defaultdict(list)
for kind in ("fire", "health"):
    for row in rows_of(kind):
        ccn = row[CCN]
        if ccn not in providers or providers[ccn]["state"] != row["State"]:
            continue
        tag = row["Deficiency Prefix"].strip().upper() + row["Deficiency Tag Number"].strip().zfill(4)
        if tag not in ANY and not (tag == "F0584" and HEAT.search(row["Deficiency Description"])):
            continue
        date = row["Survey Date"].strip()
        if not first_day <= date <= last_day:
            continue
        cites[ccn].append((tag, date, int(row["Inspection Cycle"]), row["Correction Date"].strip() != "",
                           row["Scope Severity Code"].strip().upper(), row["Standard Deficiency"].strip() == "Y",
                           row["Complaint Deficiency"].strip() == "Y"))

# Winter counties, from the replay file. This is the same JSON file the TypeScript script reads (the storm alerts
# are not in the CMS files), so the county list itself is not checked independently; the home-to-county step is.
replay = json.loads(Path(f"public-data/storms/{published['winter']['replayId']}.json").read_text())
winter = {c["fips"] for c in replay["counties"] if len(set(c["events"])) >= WINTER_TYPES}
assert not any(f.startswith("09") for f in winter), "a Connecticut replay county reached the winter list"


def replay_fips(fips):
    # Alaska's Valdez-Cordova area (02261) was split into 02063 and 02066 after the replay map was drawn.
    return "02261" if fips in ("02063", "02066") else fips


# Homes whose county could not be matched (Connecticut planning regions) are
# 'other' here. That is safe only because no Connecticut county is a winter county (asserted above).
unmatched = [ccn for ccn, p in providers.items() if p["fips"] is None]
assert all(providers[ccn]["state"] == "CT" for ccn in unmatched), "non-Connecticut home without a county"

homes_by_state = defaultdict(int)
cited_by_state = defaultdict(int)
repeat_by_state = defaultdict(int)
undated_cited_by_state = defaultdict(int)
undated_any_by_state = defaultdict(int)
repeat = three_days = two_cycles = repeat_two_cycles = cited_total = 0
bucket = {"winter": [0, 0, 0], "other": [0, 0, 0]}  # homes, cited, any
for ccn, provider in providers.items():
    state = provider["state"]
    rows = cites.get(ccn, [])
    cited = [r for r in rows if r[0] in CITED]
    homes_by_state[state] += 1
    if cited:
        cited_total += 1
        cited_by_state[state] += 1
        days = len({r[1] for r in cited})
        cycles = len({r[2] for r in cited})
        if days >= 2:
            repeat += 1
            repeat_by_state[state] += 1
        three_days += days >= 3
        two_cycles += cycles >= 2
        repeat_two_cycles += days >= 2 and cycles >= 2
    if any(not r[3] for r in cited):
        undated_cited_by_state[state] += 1
    if any(not r[3] for r in rows):
        undated_any_by_state[state] += 1
    in_winter = provider["fips"] is not None and replay_fips(provider["fips"]) in winter
    counts = bucket["winter" if in_winter else "other"]
    counts[0] += 1
    counts[1] += bool(cited)
    counts[2] += bool(rows)


def severity_tally(rows):
    letters = defaultdict(int)
    out = {"citations": len(rows), "gOrHigher": 0, "standardOnly": 0, "complaintOnly": 0, "both": 0, "neither": 0}
    for r in rows:
        letters[r[4]] += 1
        out["gOrHigher"] += "G" <= r[4] <= "L"
        key = "both" if r[5] and r[6] else "complaintOnly" if r[6] else "standardOnly" if r[5] else "neither"
        out[key] += 1
    return {**out, "byLetter": dict(sorted(letters.items()))}


all_rows = [r for rows in cites.values() for r in rows]


def by_count(counts):
    return dict(sorted(counts.items(), key=lambda item: (-item[1], item[0])))


ordered = sorted(
    homes_by_state,
    key=lambda s: (-Fraction(cited_by_state[s], homes_by_state[s]), -cited_by_state[s], s),
)
states = []
for state in ordered:
    share = Fraction(cited_by_state[state], homes_by_state[state])
    rank = 1 + next(i for i, other in enumerate(ordered) if Fraction(cited_by_state[other], homes_by_state[other]) == share)
    states.append({
        "state": state, "homes": homes_by_state[state], "cited": cited_by_state[state],
        "sharePercent": percent(cited_by_state[state], homes_by_state[state]), "rank": rank,
    })

w, o = bucket["winter"], bucket["other"]
expected = {
    "release": release,
    "window": {"from": first_day, "through": last_day},
    "homes": len(providers),
    "citedHomes": cited_total,
    "citedSharePercent": percent(cited_total, len(providers)),
    "repeat": {"homes": repeat, "threeOrMoreDays": three_days, "twoOrMoreCycles": two_cycles, "repeatAndTwoCycles": repeat_two_cycles, "byState": by_count(repeat_by_state)},
    "states": states,
    "statesWithNoCitedHomes": sorted(s["state"] for s in states if s["cited"] == 0),
    "severity": {"cited": severity_tally([r for r in all_rows if r[0] in CITED]), "any": severity_tally(all_rows)},
    "noCorrectionDate": {
        "citedHomes": sum(undated_cited_by_state.values()),
        "citedByState": by_count(undated_cited_by_state),
        "anyPowerOrHeatHomes": sum(undated_any_by_state.values()),
        "anyPowerOrHeatByState": by_count(undated_any_by_state),
    },
    "winter": {
        "replayId": published["winter"]["replayId"],
        "alertTypesNeeded": WINTER_TYPES,
        "winterCounties": len(winter),
        "winterHomes": w[0], "winterCited": w[1], "winterSharePercent": percent(w[1], w[0]),
        "otherHomes": o[0], "otherCited": o[1], "otherSharePercent": percent(o[1], o[0]),
        "winterAnyPowerOrHeat": w[2], "otherAnyPowerOrHeat": o[2],
        "winterAnyPowerOrHeatSharePercent": percent(w[2], w[0]),
        "otherAnyPowerOrHeatSharePercent": percent(o[2], o[0]),
    },
}


def canon(value):
    # JSON has one kind of number: 25.0 and 25 are the same. Dict order is kept (it is the display order).
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, dict):
        return [(key, canon(item)) for key, item in value.items()]
    if isinstance(value, list):
        return [canon(item) for item in value]
    return value


def same(a, b):
    return canon(a) == canon(b)


bad = [key for key in expected if not same(expected[key], published[key])]
assert not bad, f"findings.json differs from the raw CMS files in: {bad}"
assert set(expected) == set(published), set(expected) ^ set(published)
print(f"findings.json matches the raw CMS files ({release}): {len(providers)} homes, {cited_total} cited, {repeat} repeat, "
      f"{expected['noCorrectionDate']['citedHomes']}/{expected['noCorrectionDate']['anyPowerOrHeatHomes']} with no correction date, "
      f"{w[0]} homes in {len(winter)} winter counties ({w[1]} cited)")
print("Connecticut homes outside the SSA crosswalk (counted as 'other', no CT county is a winter county):", len(unmatched))
