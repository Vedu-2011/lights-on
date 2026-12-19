#!/usr/bin/env python3
"""Make the v6 voiceover clips (R01..R09) from the "Say (spoken)" column of docs/SCRIPT.md with the Mac's built-in `say`.

Same method as make-voice.py (v5): Samantha, 140 words a minute, `[pause]` = half a second, one .m4a per row.
Output: ~/Hackathons/_data/lightson/video/r11/voice/ (not in git). Earlier versions are moved aside as old-<stamp>-*, never deleted.
Live-number slots (🔄[name]) are read from a fill file (`[name] = words` per line); a row with a slot left blank is saved as
R0X.DRAFT.m4a and the voice says "blank" there.

Run:  python3 -I docs/video/make-voice-v6.py --fill docs/video/fill-v6.txt
"""
import argparse
import re
import subprocess
import sys
import time
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent.parent / "SCRIPT.md"
OUT = Path.home() / "Hackathons/_data/lightson/video/r11/voice"
PAUSE = " [[slnc 500]] "
SAY_AS = {
    "CMS": "C M S",
    "Uri": "Yoo-ree",
    "Uri's": "Yoo-ree's",
    "Codex": "Code-ex",
    "EAGLE-I": "Eagle I",
    "OIG": "O I G",
}
ROW = re.compile(r"^\| \*\*[\d:–]+ ROW (\d) · [^*]+\*\* \| (.+?) \| .+$", re.M)
SLOT = re.compile(r"🔄\[([^\]]*)\]")


def load_fill(path):
    fill = {}
    for line in Path(path).read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            if value.strip():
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

    text = SLOT.sub(slot, text).replace("[pause]", PAUSE)
    for word, said in SAY_AS.items():
        text = re.sub(rf"(?<![\w-]){re.escape(word)}(?![\w'-])", said, text)
    return text, missing


def seconds(path):
    out = subprocess.run(["afinfo", str(path)], capture_output=True, text=True, check=True).stdout
    found = re.search(r"estimated duration: ([\d.]+)", out)
    return float(found.group(1)) if found else 0.0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default="Samantha")
    parser.add_argument("--rate", type=int, default=140)
    parser.add_argument("--fill", required=True)
    parser.add_argument("--out", default=str(OUT), help="folder for the R01..R09 clips")
    args = parser.parse_args()

    rows = ROW.findall(SCRIPT.read_text())
    if len(rows) != 9:
        sys.exit(f"Expected 9 rows in SCRIPT.md, found {len(rows)}")
    fill = load_fill(args.fill)
    out_dir = Path(args.out).expanduser()
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    total = 0.0
    print("| Clip | Seconds | Final? | Slots still blank |\n|---|---|---|---|")
    for number, say in rows:
        seg = f"R0{number}"
        speech, missing = to_speech(say.strip(), fill)
        name = f"{seg}{'.DRAFT' if missing else ''}.m4a"
        for old in (out_dir / f"{seg}.m4a", out_dir / f"{seg}.DRAFT.m4a"):
            if old.exists():
                old.rename(out_dir / f"old-{stamp}-{old.name}")
        aiff = out_dir / f"{seg}.tmp.aiff"
        try:
            subprocess.run(["say", "-v", args.voice, "-r", str(args.rate), "-o", str(aiff), speech], check=True)
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", str(aiff), str(out_dir / name)], check=True)
        finally:
            aiff.unlink(missing_ok=True)
        length = seconds(out_dir / name)
        total += length
        print(f"| {name} | {length:.1f} | {'no' if missing else 'yes'} | {' '.join(missing) or '-'} |")
    print(f"| TOTAL | {total:.1f} ({int(total // 60)}:{int(total % 60):02d}) | | |")


if __name__ == "__main__":
    main()
