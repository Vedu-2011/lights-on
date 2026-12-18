import csv
import hashlib
import json
import random
import re
from os import environ
from sys import argv
from collections import Counter, defaultdict
from pathlib import Path

snapshot = Path("public-data")
meta = json.loads((snapshot / "meta.json").read_text())
stats = json.loads((snapshot / "stats.json").read_text())
raw = Path(environ.get("DATA_DIR", Path.home() / "Hackathons/_data/lightson/raw")) / meta["release"]
manifest = json.loads((raw / "meta.json").read_text())
phones = json.loads((snapshot / "phones.json").read_text())
homes = {h["ccn"]: h for h in json.loads((snapshot / "homes.json").read_text())}
seed = int(argv[1]) if len(argv) > 1 else 20261217
rng = random.Random(seed)
sample = set(rng.sample(sorted(homes), 10))
selected = {"E0041", "E0015", "K0918", "K0911", "K0916"}
ccn_key = "CMS Certification Number (CCN)"
expected = defaultdict(Counter)
all_cycle_homes = set()
inside_window = Counter()
all_dates = Counter()
unmatched = []
providers = {}
raw_phones = {}
raw_covariates = {}
tags_by_provider = defaultdict(Counter)
undated_by_provider = Counter()
for file in sorted(manifest["files"], key=lambda file: file["kind"] != "providers"):
    with (raw / file["file"]).open("rb") as handle:
        assert hashlib.file_digest(handle, "sha256").hexdigest() == file["sha256"]
    count = 0
    with (raw / file["file"]).open(newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            count += 1
            ccn = row[ccn_key]
            if file["kind"] == "providers":
                providers[ccn] = row["State"]
                _d = re.sub(r"\D", "", row["Telephone Number"])
                if re.fullmatch(r"[2-9]\d{9}", _d):
                    raw_phones[ccn] = _d
                _chain = row["Chain ID"].strip()
                raw_covariates[ccn] = {
                    "ownership": row["Ownership Type"].strip(),
                    "urban": row["Urban"].strip() == "Y",
                    "chainId": _chain or None,
                    "chainFacilities": int(row["Number of Facilities in Chain"]) if _chain else None,
                }
                assert row["Urban"].strip() in ("Y", "N"), f"Urban is not Y or N for {ccn}"
                if homes[ccn]["countyFips"] is None:
                    unmatched.append(ccn)
                if ccn in sample:
                    home = homes[ccn]
                    for published, original in [
                        ("ccn", ccn_key), ("name", "Provider Name"), ("address", "Provider Address"),
                        ("city", "City/Town"), ("state", "State"), ("zip", "ZIP Code"),
                    ]:
                        assert home[published] == row[original], (ccn, published)
                    digits = re.sub(r"\D", "", row["Telephone Number"])
                    assert phones.get(ccn) == (digits if re.fullmatch(r"[2-9]\d{9}", digits) else None), (ccn, "phone")
                    for published, original in [
                        ("latitude", "Latitude"), ("longitude", "Longitude"),
                        ("beds", "Number of Certified Beds"), ("residents", "Average Number of Residents per Day"),
                    ]:
                        assert home[published] == (float(row[original]) if row[original].strip() else None), (ccn, published)
                continue

            tag = row["Deficiency Prefix"] + row["Deficiency Tag Number"]
            description = row["Deficiency Description"].strip()
            if providers.get(ccn) != row["State"]:
                continue
            if tag not in selected and not (tag == "F0584" and re.search(r"\b(heat(ing|ed|ers?)?|temperatures?)\b", description, re.I)):
                continue
            all_cycle_homes.add(ccn)
            all_dates[tag] += 1
            date = row["Survey Date"]
            if not meta["window"]["from"] <= date <= meta["window"]["through"]:
                continue
            inside_window[tag] += 1
            correction = row["Correction Date"].strip() or None
            tags_by_provider[ccn][tag] += 1
            undated_by_provider[ccn] += correction is None
            if ccn in sample:
                status = row["Deficiency Corrected"].strip()
                confirmed = status == "Deficient, Provider has date of correction" and bool(correction and correction <= meta["release"])
                expected[ccn][(
                    tag, date, description, row["Scope Severity Code"], confirmed, correction,
                    status, int(row["Inspection Cycle"]),
                    row["Standard Deficiency"] == "Y", row["Complaint Deficiency"] == "Y",
                )] += 1
    assert count == file["rows"]

ordered_fields = (
    "tag", "date", "description", "scopeSeverity", "corrected", "correctionDate",
    "correctionStatus", "cycle", "standard", "complaint",
)
for ccn in sorted(sample):
    state = homes[ccn]["state"]
    shard = snapshot / "citations" / f"{state}.json"
    values = json.loads(shard.read_text()).get(ccn, []) if shard.exists() else []
    found = Counter(tuple(entry[key] for key in ordered_fields) for entry in values)
    assert found == expected[ccn], ccn
    assert len(values) == homes[ccn]["citationCount"], ccn

assert sum(inside_window.values()) == meta["counts"]["citations"]
assert {ccn: home["state"] for ccn, home in homes.items()} == providers
by_state = defaultdict(Counter)
for ccn, state in providers.items():
    tags = tags_by_provider.get(ccn, {})
    undated = undated_by_provider[ccn]
    by_state[state].update({
        "homes": 1,
        "homesAnyPowerHeatCitation": bool(tags),
        "citedHomesE0041E0015": "E0041" in tags or "E0015" in tags,
        "citations": sum(tags.values()),
        "anyPowerOrHeatCitationHomes": bool(tags),
        "citedForE0041": "E0041" in tags,
        "citedForE0015": "E0015" in tags,
        "citedForE0041OrE0015": "E0041" in tags or "E0015" in tags,
        "noCorrectionDateHomes": undated > 0,
        "noCorrectionDateCitations": undated,
    })
national = Counter()
for counts in by_state.values():
    national.update(counts)
assert phones == raw_phones, "phones.json differs from the raw CMS telephone column"
covariates = json.loads((Path(__file__).resolve().parents[1] / "public-data" / "covariates.json").read_text())
assert covariates == raw_covariates, "covariates.json differs from the raw CMS Provider Info columns"
assert stats == {"release": manifest["release"], **national, "byState": by_state}
print(f"Seed {seed}: {len(sample)} providers and {sum(sum(rows.values()) for rows in expected.values())} citations match the raw CSVs")
print(f"All {len(phones)} phones match the raw CMS telephone column")
print(f"All {len(covariates)} homes' ownership, chain and urban values match the raw CMS Provider Info columns")
print(f"Stats match the raw CSVs nationally and across {len(by_state)} states and territories")
print("CCNs:", ", ".join(sorted(sample)))
print("Unfiltered CMS cycles:", len(all_cycle_homes), dict(sorted(all_dates.items())))
print("Inclusive release window:", dict(sorted(inside_window.items())))
print("Unmatched CCNs:", unmatched)
