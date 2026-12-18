#!/usr/bin/env python3
"""Make the Lights On voiceover clips from docs/video/VOICEOVER.md with the Mac's built-in `say`.

One .m4a per segment (V01..V13, V01-calm, V10-calm) into ~/Hackathons/_data/lightson/video/voice/ (not in git).
Segments that still have a 🔄 slot are saved as <id>.DRAFT.m4a and the slot is read as "blank": timing only.
To make final clips on recording day, put the live numbers in a fill file (one `slot text = spoken words` per line)
and pass it with --fill. Example line:  [N] = 31

Run:  python3 -I docs/video/make-voice.py [--voice Samantha] [--rate 140] [--fill fill.txt]
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path

DOC = Path(__file__).resolve().parent / "VOICEOVER.md"
OUT = Path.home() / "Hackathons/_data/lightson/video/voice"
PAUSE = " [[slnc 500]] "
SAY_AS = {  # how the voice should say a word (see "Pronunciation" in VOICEOVER.md)
    "CMS": "C M S",
    "Uri": "Yoo-ree",
    "Uri's": "Yoo-ree's",
    "Codex": "Code-ex",
}
SEGMENT = re.compile(r"^\*\*(V\d\d(?:-calm)?) — [^*]+\*\*.*?\n> (.+?)$", re.M | re.S)
SLOT = re.compile(r"🔄\[([^\]]*)\]")


def load_fill(path):
    fill = {}
    if not path:
        return fill
    for line in Path(path).read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            fill[key.strip()] = value.strip()
    return fill


def to_speech(text, fill):
    missing = []

    def slot(match):
        key = f"[{match.group(1)}]"
        if key in fill:
            return fill[key]
        missing.append(key)
        return "blank"

    text = SLOT.sub(slot, text)
    text = text.replace("[pause]", PAUSE)
    for word, said in SAY_AS.items():
        text = re.sub(rf"\b{re.escape(word)}(?![\w'])", said, text)
    return text, missing


def seconds(path):
    out = subprocess.run(["afinfo", str(path)], capture_output=True, text=True, check=True).stdout
    found = re.search(r"estimated duration: ([\d.]+)", out)
    return float(found.group(1)) if found else 0.0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default="Samantha")
    parser.add_argument("--rate", type=int, default=140, help="words per minute")
    parser.add_argument("--fill", help="file with `[slot] = words` lines")
    args = parser.parse_args()

    segments = SEGMENT.findall(DOC.read_text())
    if not segments:
        sys.exit("No segments found in VOICEOVER.md")
    fill = load_fill(args.fill)
    OUT.mkdir(parents=True, exist_ok=True)
    print("| Clip | Seconds | Final? | Slots still blank |\n|---|---|---|---|")
    for seg_id, quote in segments:
        speech, missing = to_speech(quote.strip(), fill)
        name = f"{seg_id}{'.DRAFT' if missing else ''}.m4a"
        aiff = OUT / f"{seg_id}.tmp.aiff"
        subprocess.run(["say", "-v", args.voice, "-r", str(args.rate), "-o", str(aiff), speech], check=True)
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", str(aiff), str(OUT / name)], check=True)
        aiff.unlink()
        stale = OUT / (f"{seg_id}.m4a" if missing else f"{seg_id}.DRAFT.m4a")
        if stale.exists():  # keep only the newest version of each clip
            stale.rename(OUT / f"old-{stale.name}")
        print(f"| {name} | {seconds(OUT / name):.1f} | {'no' if missing else 'yes'} | {' '.join(missing) or '-'} |")


if __name__ == "__main__":
    main()
