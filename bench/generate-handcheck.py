"""Generate the CMS CSV column for the wave 3 hand check."""
import argparse
import csv
from datetime import date
import json
from pathlib import Path
import random
import re

CCN = "CMS Certification Number (CCN)"
SEED = 20261206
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
                    results[ccn].add((tag, survey.isoformat(), correction))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider_csv", type=Path)
    parser.add_argument("fire_csv", type=Path)
    parser.add_argument("health_csv", type=Path)
    parser.add_argument("--release", required=True, type=date.fromisoformat)
    args = parser.parse_args()
    ccns = sampled_ccns(args.provider_csv)
    start = args.release.replace(year=args.release.year - 3)
    results = read_citations([args.fire_csv, args.health_csv], ccns, start, args.release)
    with Path("bench/handcheck-40.csv").open("w", encoding="utf-8", newline="") as target:
        writer = csv.writer(target, lineterminator="\n")
        writer.writerow(["ccn", "our_tags_dates", "cms_csv_tags_dates", "medicare_care_compare_tags_dates"])
        for ccn, citations in results.items():
            entries = [
                {"tag": tag, "surveyDate": survey, "correctionDate": correction}
                for tag, survey, correction in sorted(citations, key=lambda entry: (entry[0], entry[1], entry[2] or ""))
            ]
            writer.writerow([ccn, "", json.dumps(entries, separators=(",", ":")), ""])
    print(f"{len(ccns)} CCNs, {sum(bool(entries) for entries in results.values())} with matching citations")


if __name__ == "__main__":
    main()
