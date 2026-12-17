"""Compare the seeded sample against two independent CMS data representations."""
import argparse
import csv
import hashlib
from datetime import date
import json
from pathlib import Path
import random
import re

CCN = "CMS Certification Number (CCN)"
SEED = 20261206
CORRECTED_STATUS = "Deficient, Provider has date of correction"
TAGS = {"E0041", "E0015", "K0918", "K0911", "K0916"}


def sampled_ccns(provider_csv):
    with provider_csv.open(encoding="utf-8-sig", newline="") as source:
        ccns = {row[CCN].strip() for row in csv.DictReader(source)}
    ccns.discard("")
    return random.Random(SEED).sample(sorted(ccns), 40)


def read_citations(files, ccns, earliest, release):
    results = {ccn: set() for ccn in ccns}
    for file in files:
        with file.open(encoding="utf-8-sig", newline="") as source:
            for row in csv.DictReader(source):
                ccn = row[CCN].strip()
                if ccn not in results:
                    continue
                tag = row["Deficiency Prefix"].strip() + row["Deficiency Tag Number"].strip().zfill(4)
                heat = tag == "F0584" and re.search(
                    r"\b(?:heat|temperature)s?\b", row["Deficiency Description"], re.IGNORECASE
                )
                if tag not in TAGS and not heat:
                    continue
                survey = date.fromisoformat(row["Survey Date"].strip())
                if earliest <= survey <= release:
                    correction = row["Correction Date"].strip() or None
                    status = row["Deficiency Corrected"].strip()
                    corrected = (
                        status == CORRECTED_STATUS
                        and correction is not None
                        and date.fromisoformat(correction) <= release
                    )
                    results[ccn].add((tag, survey.isoformat(), correction, corrected, status))
    return results


def check_hashes(published, files):
    """The raw files must be the exact ones the published data was built from."""
    meta = json.loads((published / "meta.json").read_text(encoding="utf-8"))
    expected = {entry["sha256"] for entry in meta["files"]}
    for file in files:
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        if digest not in expected:
            raise ValueError(f"{file.name} (sha256 {digest}) is not one of the files in {published}/meta.json")


def read_published(published, ccns, earliest, release):
    meta = json.loads((published / "meta.json").read_text(encoding="utf-8"))
    if meta["release"] != release.isoformat() or meta["window"] != {
        "from": earliest.isoformat(), "through": release.isoformat()
    }:
        raise ValueError("Published CMS release or survey window differs from the raw snapshot")

    homes = json.loads((published / "homes.json").read_text(encoding="utf-8"))
    states = {home["ccn"]: home["state"] for home in homes}
    cited_by_state = {}
    results = {}
    for ccn in ccns:
        state = states[ccn]
        if state not in cited_by_state:
            state_file = published / "citations" / f"{state}.json"
            cited_by_state[state] = json.loads(state_file.read_text(encoding="utf-8"))
        results[ccn] = {
            (
                entry["tag"],
                entry["date"],
                entry.get("correctionDate"),
                entry["corrected"],
                entry["correctionStatus"],
            )
            for entry in cited_by_state[state].get(ccn, [])
        }
    return results


def serialize(citations):
    entries = [
        {
            "tag": tag,
            "surveyDate": survey,
            "correctionDate": correction,
            "corrected": corrected,
            "correctionStatus": status,
        }
        for tag, survey, correction, corrected, status in sorted(
            citations, key=lambda entry: (entry[0], entry[1], entry[2] or "", entry[4])
        )
    ]
    return json.dumps(entries, separators=(",", ":"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider_csv", type=Path)
    parser.add_argument("fire_csv", type=Path)
    parser.add_argument("health_csv", type=Path)
    parser.add_argument("--release", required=True, type=date.fromisoformat)
    parser.add_argument("--published", required=True, type=Path)
    args = parser.parse_args()
    check_hashes(args.published, [args.provider_csv, args.fire_csv, args.health_csv])
    ccns = sampled_ccns(args.provider_csv)
    start = args.release.replace(year=args.release.year - 3)
    raw = read_citations([args.fire_csv, args.health_csv], ccns, start, args.release)
    published = read_published(args.published, ccns, start, args.release)
    with Path("bench/handcheck-40.csv").open("w", encoding="utf-8", newline="") as target:
        writer = csv.writer(target, lineterminator="\n")
        writer.writerow(["ccn", "our_citations", "cms_csv_citations", "medicare_care_compare_citations"])
        for ccn in ccns:
            writer.writerow([ccn, serialize(published[ccn]), serialize(raw[ccn]), ""])

    matches = sum(raw[ccn] == published[ccn] for ccn in ccns)
    cited_homes = sum(bool(entries) for entries in raw.values())
    triples = sum(map(len, raw.values()))
    print(f"{matches}/{len(ccns)} exact matches; {triples} distinct CMS triples across {cited_homes} homes")
    for ccn in ccns:
        if raw[ccn] != published[ccn]:
            print(f"{ccn}: app={serialize(published[ccn])} CMS={serialize(raw[ccn])}")
    if matches != len(ccns):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
