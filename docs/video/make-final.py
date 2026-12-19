#!/usr/bin/env python3
"""Lights On FINAL demo video (Dec 19, 2026): title card + 9 rows (R01..R09 voice + beat clips) + end card.

Run:  python3 -I docs/video/make-final.py --fill docs/video/fill-final.txt
Needs ffmpeg + Pillow (no drawtext filter, so every text is a Pillow PNG). Inputs (not in git), all under ~/Hackathons/_data/lightson/video/:
  final/voice/R01..R09.m4a   (docs/video/make-voice-v6.py --fill docs/video/fill-final.txt --out final/voice)
  final/rec/clips/B*.mp4     (re-recorded from production on Dec 19 so every live number matches the site that day)
  r11/clips/B01b, B08b       (OIG page and the two text cards, which do not change)
Output: final/lights-on-final.mp4 (1920x1080, 30 fps, H.264 + AAC) and final/EDIT-NOTES.md (beat -> clip -> time).

Rules: a clip window is never sped up past 1.25x; if the windows are shorter than the voice, the last frame holds;
captions are one sentence at a time, snapped to the pauses in the voice; the music bed is made here from sine tones
(no outside audio, nothing to license).
"""
import argparse
import math
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = Path.home() / "Hackathons/_data/lightson/video"
FINAL = BASE / "final"
SCRIPT = Path(__file__).resolve().parent.parent / "SCRIPT.md"
W, H, FPS = 1920, 1080, 30
MAX_SPEED = 1.25
MIN_SPEED = 0.7        # slowest a screen clip may play (a short clip is slowed a little, then holds on its last frame)
LEAD, TAIL = 0.3, 0.6
TITLE_S, END_S = 4.5, 5.0
LIVE_URL = "https://lights-on-theta.vercel.app"
FONT = "/System/Library/Fonts/Helvetica.ttc"
FONT_BOLD_INDEX = 1
BG = (11, 17, 24)
YELLOW = (255, 214, 102)
MUSIC_DB = -27          # music bed level under the voice

HEADLINE_BIG = "1,637 of 14,681"
HEADLINE_SUB = "US nursing homes were cited for emergency power or supply problems in 3 years"
HEADLINE_SRC = "CMS inspection data released Dec 2, 2026 · tags E0041 and E0015 · lights-on-theta.vercel.app/research"
CALLOUT_CALLLIST = ("Tonight's ranked call list", "for county emergency workers · “Print a call list”")

# row -> list of windows (clip, start s, length s, extra). extra: zoom=(cx, cy, end_zoom) slow zoom, callout=(line1, line2).
ROWS = {
    1: [("B01b_hook-oig", 1.6, 6.4, {}), ("B01a_hook-home", 0.4, 9.6, {"zoom": (700, 470, 1.18)}), ("B01a_hook-home", 10.5, 8.8, {})],
    2: [("B02_intro-strip", 1.0, 5.2, {}), ("B04_calllist", 1.2, 4.4, {"callout": CALLOUT_CALLLIST}), ("B02_intro-strip", 14.2, 4.6, {})],
    3: [("B03a_county", 4.2, 9.6, {}), ("B03b_home", 0.2, 19.0, {})],
    4: [("B04_calllist", 6.4, 13.8, {})],
    5: [("B05a_uri-replay", 3.2, 4.5, {}), ("B05a_uri-replay", 12.2, 3.5, {}), ("B05a_uri-replay", 28.0, 5.0, {}),
        ("B05b_uri-outages", 4.6, 5.4, {}), ("B05b_uri-outages", 11.0, 7.0, {}), ("B05b_uri-outages", 19.0, 5.0, {})],
    6: [("B06a_research-validation", 0.8, 16.5, {}), ("B06b_dataset-download", 4.0, 4.5, {})],
    7: [("B07a_findings-home", 1.2, 5.0, {}), ("B07b_findings-research", 3.0, 9.5, {"zoom": (1100, 520, 1.3)})],
    8: [("B08a_limits", 2.0, 10.2, {"zoom": (1000, 420, 1.22)})],
    9: [("B09a_close-mobile", 0.2, 7.6, {}), ("B09b_close-developers", 0.4, 5.4, {}), ("B09c_close-headline", 0.2, 6.0, {})],
}
# Row 8 ends with the two text cards (no voice) after the voice stops.
ROW_EXTRA_AFTER = {8: ("r11", "B08b_cards", 4.7)}

SLOT = re.compile(r"🔄\[([^\]]*)\]")
ROW = re.compile(r"^\| \*\*[\d:–]+ ROW (\d) · [^*]+\*\* \| (.+?) \| .+$", re.M)


def run(cmd, capture=False):
    done = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
    if done.returncode:
        sys.exit(f"command failed: {' '.join(map(str, cmd))[:300]}\n{done.stderr[-1500:]}")
    return done.stdout + done.stderr if capture else done.stdout


def duration(path):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).strip())


def load_fill(path):
    fill = {}
    for line in Path(path).read_text().splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            if value.strip():
                fill[key.strip()] = value.strip()
    return fill


def clip_path(name):
    for folder in (FINAL / "rec/clips", BASE / "r11/clips"):
        found = folder / f"{name}.mp4"
        if found.exists():
            return found
    sys.exit(f"missing clip {name}")


def font(size, bold=False):
    return ImageFont.truetype(FONT, size, index=FONT_BOLD_INDEX if bold else 0)


def centered(draw, text, y, fnt, fill):
    draw.text(((W - draw.textlength(text, font=fnt)) / 2, y), text, font=fnt, fill=fill)


# ---------- text pictures ----------
def wrap(draw, text, fnt, max_w):
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if draw.textlength(trial, font=fnt) <= max_w or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line]


def caption_png(text, path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    fnt = font(48, bold=True)
    lines = wrap(draw, text, fnt, 1480)
    line_h, pad = 62, 24
    box_h = line_h * len(lines) + pad * 2
    box_w = int(max(draw.textlength(l, font=fnt) for l in lines)) + pad * 4
    x0, y1 = (W - box_w) // 2, H - 50
    draw.rounded_rectangle((x0, y1 - box_h, x0 + box_w, y1), 22, fill=(8, 14, 22, 232))
    for i, l in enumerate(lines):
        draw.text(((W - draw.textlength(l, font=fnt)) / 2, y1 - box_h + pad + i * line_h + 2), l, font=fnt, fill=(255, 255, 255, 255))
    img.save(path)


def callout_png(lines, path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    big, small = font(74, bold=True), font(40)
    box_w = int(max(draw.textlength(lines[0], font=big), draw.textlength(lines[1], font=small))) + 120
    x0, y0, box_h = (W - box_w) // 2, 70, 200
    draw.rounded_rectangle((x0, y0, x0 + box_w, y0 + box_h), 26, fill=(8, 14, 22, 240))
    centered(draw, lines[0], y0 + 26, big, YELLOW)
    centered(draw, lines[1], y0 + 126, small, (235, 240, 245))
    img.save(path)


def title_png(path):
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    centered(draw, "LIGHTS ON", 130, font(46, bold=True), (150, 165, 180))
    centered(draw, HEADLINE_BIG, 320, font(205, bold=True), YELLOW)
    lines = wrap(draw, HEADLINE_SUB, font(66, bold=True), 1500)
    for i, l in enumerate(lines):
        centered(draw, l, 620 + i * 84, font(66, bold=True), (245, 248, 250))
    centered(draw, HEADLINE_SRC, 900, font(32), (150, 165, 180))
    centered(draw, "Hackstead: Winterfest · built by Vedhanth", 960, font(32), (150, 165, 180))
    img.save(path)


def end_png(path):
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)
    centered(draw, "Lights On", 300, font(170, bold=True), YELLOW)
    centered(draw, "When the storm comes, know who to call first.", 520, font(58), (235, 240, 245))
    centered(draw, LIVE_URL, 650, font(76, bold=True), (255, 255, 255))
    centered(draw, "Data: National Weather Service + CMS inspection records · open source · free API at /developers", 800, font(34), (150, 165, 180))
    centered(draw, "A citation is a reason to call and ask. It is not a prediction.", 860, font(34), (150, 165, 180))
    img.save(path)


# ---------- captions snapped to the voice's pauses ----------
def chunks(raw, fill):
    out = []
    text = SLOT.sub(lambda m: fill.get(f"[{m.group(1)}]", "…"), raw)
    for part in text.split("[pause]"):
        for sentence in re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", part).strip()):
            if not sentence:
                continue
            if len(sentence) > 95 and ", " in sentence:
                pieces = sentence.split(", ")
                half = len(pieces) // 2 or 1
                out += [", ".join(pieces[:half]) + ",", ", ".join(pieces[half:])]
            else:
                out.append(sentence)
    return out


def silences(voice):
    log = run(["ffmpeg", "-hide_banner", "-i", voice, "-af", "silencedetect=noise=-38dB:d=0.16", "-f", "null", "-"], capture=True)
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    return [((s + e) / 2) for s, e in zip(starts, ends)]


def caption_spans(pieces, voice_len, mids):
    words = [max(1, len(p.split())) for p in pieces]
    total, acc, cuts = sum(words), 0, []
    for w in words[:-1]:
        acc += w
        guess = voice_len * acc / total
        near = min(mids, key=lambda m: abs(m - guess), default=None)
        cuts.append(near if near is not None and abs(near - guess) <= 1.6 else guess)
    edges = [0.0] + cuts + [voice_len]
    return [(p, edges[i], edges[i + 1]) for i, p in enumerate(pieces)]


# ---------- video pieces ----------
VIDEO_ARGS = ["-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", str(FPS)]
AUDIO_ARGS = ["-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2"]


def window(clip, start, length, extra, tmp, tag):
    out = tmp / f"win-{tag}.mp4"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-ss", start, "-t", length, "-i", clip_path(clip)]
    fit = f"fps={FPS},scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=0x0b1118"
    if "zoom" in extra:
        cx, cy, z_end = extra["zoom"]
        step = (z_end - 1) / (length * FPS)
        fit += (f",zoompan=z='min(1+{step:.6f}*on,{z_end})':x='max(0,min(iw-iw/zoom,{cx}-iw/zoom/2))':"
                f"y='max(0,min(ih-ih/zoom,{cy}-ih/zoom/2))':d=1:s={W}x{H}:fps={FPS}")
    if "callout" in extra:
        png = tmp / f"callout-{tag}.png"
        callout_png(extra["callout"], png)
        cmd += ["-i", png, "-filter_complex", f"[0:v]{fit}[b];[b][1:v]overlay=0:0[v]", "-map", "[v]"]
    else:
        cmd += ["-vf", fit]
    run(cmd + ["-an"] + VIDEO_ARGS + [out])
    return out


def build_row(n, say, fill, tmp, clock):
    voice = FINAL / f"voice/R0{n}.m4a"
    v_len = duration(voice)
    seg_len = LEAD + v_len + TAIL
    wins = [window(c, s, l, x, tmp, f"{n}-{i}") for i, (c, s, l, x) in enumerate(ROWS[n])]
    listing = tmp / f"row{n}.txt"
    listing.write_text("".join(f"file '{w}'\n" for w in wins))
    joined = tmp / f"row{n}-joined.mp4"
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listing, "-c", "copy", joined])
    natural = duration(joined)
    speed = min(MAX_SPEED, max(MIN_SPEED, natural / seg_len))
    spans = caption_spans(chunks(say, fill), v_len, silences(voice))
    pngs = []
    for i, (text, _, _) in enumerate(spans):
        png = tmp / f"cap-{n}-{i}.png"
        caption_png(text, png)
        pngs.append(png)
    chain = (f"[0:v]setpts=PTS/{speed},tpad=stop_mode=clone:stop_duration={seg_len:.2f},trim=duration={seg_len:.3f},setpts=PTS-STARTPTS[v0]")
    last = "v0"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", joined, "-i", voice]
    for i, (png, (_, a, b)) in enumerate(zip(pngs, spans)):
        cmd += ["-i", png]
        chain += f";[{last}][{i + 2}:v]overlay=enable='between(t,{LEAD + a:.2f},{LEAD + b - 0.04:.2f})'[v{i + 1}]"
        last = f"v{i + 1}"
    ms = int(LEAD * 1000)
    chain += (f";[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=8dB,alimiter=limit=0.9,adelay={ms}|{ms},apad,"
              f"atrim=duration={seg_len:.3f}[a]")
    out = tmp / f"seg-{n}.mp4"
    run(cmd + ["-filter_complex", chain, "-map", f"[{last}]", "-map", "[a]"] + VIDEO_ARGS + AUDIO_ARGS + [out])
    parts = [out]
    total = seg_len
    if n in ROW_EXTRA_AFTER:
        folder, name, secs = ROW_EXTRA_AFTER[n]
        extra = tmp / f"seg-{n}-extra.mp4"
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", BASE / folder / "clips" / f"{name}.mp4", "-f", "lavfi", "-t", secs,
             "-i", "anullsrc=r=44100:cl=stereo", "-t", secs, "-vf", f"fps={FPS},scale={W}:{H}", "-shortest"] + VIDEO_ARGS + AUDIO_ARGS + [extra])
        parts.append(extra)
        total += duration(extra)
    info = dict(row=n, start=clock, length=total, voice_s=v_len, speed=speed, natural=natural, wins=ROWS[n], caps=spans)
    return parts, info


def card(png, seconds, out, zoom_to=None):
    vf = f"fps={FPS}"
    if zoom_to:
        step = (zoom_to - 1) / (seconds * FPS)
        vf = (f"scale=3840:2160,zoompan=z='min(1+{step:.6f}*on,{zoom_to})':x='iw/2-iw/zoom/2':y='ih*0.36-ih/zoom*0.36':"
              f"d=1:s={W}x{H}:fps={FPS}")
    run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-framerate", FPS, "-t", seconds, "-i", png, "-f", "lavfi", "-t", seconds,
         "-i", "anullsrc=r=44100:cl=stereo", "-vf", vf, "-shortest"] + VIDEO_ARGS + AUDIO_ARGS + [out])


def music_bed(seconds, out):
    """Soft pad: A minor - F - C - G, four sine notes per chord, each chord 9 s with 3 s overlaps. All made here."""
    chords = [(110.0, 164.81, 220.0, 261.63), (87.31, 174.61, 220.0, 261.63), (130.81, 196.0, 261.63, 329.63), (98.0, 196.0, 246.94, 293.66)]
    n = math.ceil(seconds / 6) + 1
    cmd, filters, labels = ["ffmpeg", "-y", "-loglevel", "error"], [], []
    idx = 0
    for c in range(n):
        for note in chords[c % 4]:
            cmd += ["-f", "lavfi", "-t", 9, "-i", f"sine=f={note}:r=44100"]
            delay = int(c * 6000)
            filters.append(f"[{idx}:a]volume=0.16,afade=t=in:st=0:d=3,afade=t=out:st=6:d=3,adelay={delay}|{delay}[m{idx}]")
            labels.append(f"[m{idx}]")
            idx += 1
    chain = ";".join(filters) + f";{''.join(labels)}amix=inputs={idx}:normalize=0,lowpass=f=900,volume={MUSIC_DB}dB,atrim=duration={seconds:.2f},afade=t=in:d=2,afade=t=out:st={seconds - 3:.2f}:d=3[mus]"
    run(cmd + ["-filter_complex", chain, "-map", "[mus]", "-c:a", "aac", "-b:a", "128k", out])


def mmss(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fill", required=True)
    parser.add_argument("--out", default=str(FINAL / "lights-on-final.mp4"))
    parser.add_argument("--no-music", action="store_true")
    args = parser.parse_args()
    fill = load_fill(args.fill)
    rows = {int(n): say.strip() for n, say in ROW.findall(SCRIPT.read_text())}
    if len(rows) != 9:
        sys.exit(f"expected 9 rows in SCRIPT.md, found {len(rows)}")
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    notes = []
    with tempfile.TemporaryDirectory(prefix="lightson-final-") as raw_tmp:
        tmp = Path(raw_tmp)
        title_png(tmp / "title.png")
        end_png(tmp / "end.png")
        card(tmp / "title.png", TITLE_S, tmp / "title.mp4", zoom_to=1.12)
        card(tmp / "end.png", END_S, tmp / "end.mp4")
        parts, clock = [tmp / "title.mp4"], TITLE_S
        for n in range(1, 10):
            seg_parts, info = build_row(n, rows[n], fill, tmp, clock)
            parts += seg_parts
            clock += info["length"]
            notes.append(info)
        parts.append(tmp / "end.mp4")
        listing = tmp / "all.txt"
        listing.write_text("".join(f"file '{p}'\n" for p in parts))
        silent = tmp / "no-music.mp4"
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listing, "-c", "copy", silent])
        total = duration(silent)
        if args.no_music:
            run(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-c", "copy", out_path])
        else:
            music = tmp / "music.m4a"
            music_bed(total, music)
            run(["ffmpeg", "-y", "-loglevel", "error", "-i", silent, "-i", music, "-filter_complex",
                 "[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]", "-map", "0:v", "-map", "[a]",
                 "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", out_path])
    print("| Beat | Starts | Length | Voice | Screen windows (clip @ start +length) | Speed |\n|---|---|---|---|---|---|")
    print(f"| Title card | 0:00.0 | {TITLE_S:.1f} s | none | big headline card, slow zoom | |")
    for i in notes:
        wins = "; ".join(f"{c} @{s:g}s +{l:g}s" for c, s, l, _ in i["wins"])
        if i["row"] in ROW_EXTRA_AFTER:
            wins += f"; then {ROW_EXTRA_AFTER[i['row']][1]} (cards, no voice)"
        print(f"| Row {i['row']} | {mmss(i['start'])} | {i['length']:.1f} s | R0{i['row']} ({i['voice_s']:.1f} s) | {wins} | {i['speed']:.2f}x |")
    print(f"| End card | {mmss(clock)} | {END_S:.1f} s | none | live URL card | |")
    print(f"\nTOTAL {mmss(duration(out_path))}  ->  {out_path}")


if __name__ == "__main__":
    main()
