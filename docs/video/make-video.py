#!/usr/bin/env python3
"""Lights On demo video: line each screen clip up with its voice clip, burn in captions, add title + end cards.

Run:  python3 -I docs/video/make-video.py [--fill docs/video/fill.txt] [--calm] [--out PATH]
Needs ffmpeg + Pillow. Inputs (not in git): ~/Hackathons/_data/lightson/video/clips/S<nn>-*.mp4 and voice/V<nn>*.m4a.
Writes ~/Hackathons/_data/lightson/video/final/lights-on-demo.mp4 and docs/video/EDIT.md-style timings to stdout.

Rules: a screen clip is never sped up past 1.25x; if it is shorter than its voice it holds on its last frame;
an over-long clip is trimmed at the end (clips are recorded 2-3 s long on purpose).
"""
import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = Path.home() / "Hackathons/_data/lightson/video"
DOC = Path(__file__).resolve().parent / "VOICEOVER.md"
W, H, FPS = 1920, 1080, 30
MAX_SPEED = 1.25
LEAD, TAIL = 0.35, 0.8          # quiet before and after each voice clip
TITLE_S, END_S = 3.0, 5.0
LIVE_URL = "lights-on-theta.vercel.app"
FONT = "/System/Library/Fonts/Helvetica.ttc"
# Screen-clip windows (start s, length s) — hs6's clips have long idle stretches; this keeps the part the voice talks about.
# Clips not listed play in full. Excluded clips are replaced by the cards made here.
WINDOWS = {
    "S02-strip": (0, 5.5), "S08-home": (3, 29), "S09-calllist": (14, 24), "S11-findings": (5, 29), "S12-method": (4, 32),
    "S13a-mobile": (0, 9), "S13b-developers": (0, 6), "S13c-headline": (0, 5),
}
EXCLUDED = {"S13d-endcard"}
NORMAL = [f"V{n:02d}" for n in range(1, 14)]
CALM = ["V01-calm", "V02", "V03", "V10-calm", "V05", "V07", "V08", "V09", "V11", "V12", "V13"]
SEGMENT = re.compile(r"^\*\*(V\d\d(?:-calm)?) — [^*]+\*\*.*?\n> (.+?)$", re.M | re.S)
SLOT = re.compile(r"🔄\[([^\]]*)\]")


def run(cmd):
    done = subprocess.run(cmd, capture_output=True, text=True)
    if done.returncode:
        sys.exit(f"ffmpeg failed: {' '.join(map(str, cmd))[:300]}\n{done.stderr[-1500:]}")
    return done.stdout


def duration(path):
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)])
    return float(out.strip())


def load_fill(path):
    fill = {}
    if path:
        for line in Path(path).read_text().splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                key, value = line.split("=", 1)
                if value.strip():
                    fill[key.strip()] = value.strip()
    return fill


def caption_text(raw, fill):
    text = SLOT.sub(lambda m: fill.get(f"[{m.group(1)}]", "…"), raw)
    return re.sub(r"\s+", " ", text)


def chunks(raw, fill):
    """Caption pieces: one per sentence, long ones split at commas. [pause] ends a piece."""
    out = []
    for part in raw.split("[pause]"):
        for sentence in re.split(r"(?<=[.!?])\s+", caption_text(part, fill).strip()):
            if not sentence:
                continue
            if len(sentence) > 95 and ", " in sentence:
                pieces = sentence.split(", ")
                half = len(pieces) // 2 or 1
                out += [", ".join(pieces[:half]) + ",", ", ".join(pieces[half:])]
            else:
                out.append(sentence)
    return out


def wrap(draw, text, font, max_w):
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if draw.textlength(trial, font=font) <= max_w or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line]


def caption_png(text, path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    font = ImageFont.truetype(FONT, 46)
    lines = wrap(draw, text, font, 1500)
    line_h, pad = 60, 26
    box_h = line_h * len(lines) + pad * 2
    box_w = int(max(draw.textlength(l, font=font) for l in lines)) + pad * 4
    x0, y1 = (W - box_w) // 2, H - 56
    draw.rounded_rectangle((x0, y1 - box_h, x0 + box_w, y1), 22, fill=(8, 14, 22, 215))
    for i, l in enumerate(lines):
        tw = draw.textlength(l, font=font)
        draw.text(((W - tw) / 2, y1 - box_h + pad + i * line_h + 4), l, font=font, fill=(255, 255, 255, 255))
    img.save(path)


def card_png(path, title, sub, small):
    img = Image.new("RGB", (W, H), (11, 17, 24))
    draw = ImageDraw.Draw(img)
    big, mid, tiny = (ImageFont.truetype(FONT, s) for s in (130, 54, 38))
    for text, font, y, color in ((title, big, 400, (255, 214, 102)), (sub, mid, 580, (235, 240, 245)), (small, tiny, 700, (150, 165, 180))):
        draw.text(((W - draw.textlength(text, font=font)) / 2, y), text, font=font, fill=color)
    img.save(path)


def pick_voice(seg):
    files = sorted(p for p in (BASE / "voice").glob(f"{seg}*.m4a") if not p.name.startswith("old-"))
    exact = [p for p in files if p.stem in (seg, f"{seg}.DRAFT")]
    final = [p for p in exact if "DRAFT" not in p.name]
    return (final or exact or [None])[0]


def pick_clips(seg):
    number = re.match(r"V(\d\d)", seg).group(1)
    return sorted(p for p in (BASE / "clips").glob(f"S{number}*.mp4") if p.stem not in EXCLUDED)


def windowed(clip, tmp):
    if clip.stem not in WINDOWS:
        return clip
    start, length = WINDOWS[clip.stem]
    out = tmp / f"win-{clip.stem}.mp4"
    run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(start), "-i", clip, "-t", str(length), "-an", "-c:v", "libx264",
         "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS), out])
    return out


def join(clips, tmp):
    clips = [windowed(c, tmp) for c in clips]
    if len(clips) == 1:
        return clips[0]
    listing = tmp / "join.txt"
    listing.write_text("".join(f"file '{c}'\n" for c in clips))
    out = tmp / f"{clips[0].stem}-joined.mp4"
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listing, "-c", "copy", out])
    return out


def build_segment(seg, raw, fill, tmp, index):
    voice, clips = pick_voice(seg), pick_clips(seg)
    if not voice or not clips:
        print(f"SKIP {seg}: voice={bool(voice)} clips={len(clips)}", file=sys.stderr)
        return None
    clip = join(clips, tmp)
    v_len, c_len = duration(voice), duration(clip)
    seg_len = LEAD + v_len + TAIL
    seg_len = max(seg_len, c_len / MAX_SPEED)   # a long clip stretches the part rather than going past 1.25x
    speed = min(MAX_SPEED, max(1.0, c_len / seg_len))
    pieces = chunks(raw, fill)
    words = [max(1, len(p.split())) for p in pieces]
    t, spans = LEAD, []
    for p, w in zip(pieces, words):
        end = t + v_len * w / sum(words)
        spans.append((p, t, end + 0.15))
        t = end
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", clip, "-i", voice]
    for n, (text, _, _) in enumerate(spans):
        png = tmp / f"cap-{index}-{n}.png"
        caption_png(text, png)
        cmd += ["-i", png]
    chain = f"[0:v]setpts=PTS/{speed},fps={FPS},scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=0x0b1118,tpad=stop_mode=clone:stop_duration={seg_len:.2f},trim=duration={seg_len:.3f},setpts=PTS-STARTPTS[v0]"
    last = "v0"
    for n, (_, a, b) in enumerate(spans):
        chain += f";[{last}][{n + 2}:v]overlay=enable='between(t,{a:.2f},{b:.2f})'[v{n + 1}]"
        last = f"v{n + 1}"
    chain += f";[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=8dB,alimiter=limit=0.9,adelay={int(LEAD * 1000)}|{int(LEAD * 1000)},apad,atrim=duration={seg_len:.3f}[a]"
    out = tmp / f"seg-{index:02d}.mp4"
    cmd += ["-filter_complex", chain, "-map", f"[{last}]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "160k", out]
    run(cmd)
    info = dict(seg=seg, clips=[c.name for c in clips], voice=voice.name, voice_s=v_len, clip_s=c_len, speed=speed, seg_s=seg_len)
    return out, info


def build_card(png, seconds, out):
    run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-framerate", str(FPS), "-t", str(seconds), "-i", png,
         "-f", "lavfi", "-t", str(seconds), "-i", "anullsrc=r=44100:cl=stereo", "-c:v", "libx264", "-crf", "18",
         "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-shortest", out])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fill")
    parser.add_argument("--calm", action="store_true")
    parser.add_argument("--out", default=str(BASE / "final/lights-on-demo.mp4"))
    args = parser.parse_args()
    fill = load_fill(args.fill)
    texts = dict(SEGMENT.findall(DOC.read_text()))
    order = CALM if args.calm else NORMAL
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="lightson-video-") as raw_tmp:
        tmp = Path(raw_tmp)
        title, end = tmp / "title.mp4", tmp / "end.mp4"
        card_png(tmp / "title.png", "Lights On", "Which nursing homes in tonight's storm were cited for power problems?", "Hackstead Winterfest · Vedhanth")
        card_png(tmp / "end.png", LIVE_URL, "Lights On: when the storm comes, know who to call first.", "Data: National Weather Service + CMS Care Compare · open source")
        build_card(tmp / "title.png", TITLE_S, title)
        build_card(tmp / "end.png", END_S, end)
        parts, infos, clock = [title], [], TITLE_S
        for i, seg in enumerate(order):
            built = build_segment(seg, texts[seg], fill, tmp, i)
            if built:
                parts.append(built[0])
                built[1]["start"] = clock
                clock += built[1]["seg_s"]
                infos.append(built[1])
        parts.append(end)
        listing = tmp / "all.txt"
        listing.write_text("".join(f"file '{p}'\n" for p in parts))
        run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listing, "-c", "copy", out_path])
    total = duration(out_path)
    print("| Part | Starts | Length | Voice | Screen clip(s) | Clip length | Speed |\n|---|---|---|---|---|---|---|")
    print(f"| Title card | 0:00 | {TITLE_S:.1f} s | none | card | | |")
    for i in infos:
        m, s = divmod(i["start"], 60)
        print(f"| {i['seg']} | {int(m)}:{s:04.1f} | {i['seg_s']:.1f} s | {i['voice']} ({i['voice_s']:.1f} s) | {', '.join(i['clips'])} | {i['clip_s']:.1f} s | {i['speed']:.2f}x |")
    m, s = divmod(clock, 60)
    print(f"| End card | {int(m)}:{s:04.1f} | {END_S:.1f} s | none | card | | |")
    print(f"\nTOTAL {int(total // 60)}:{total % 60:04.1f}  ->  {out_path}")


if __name__ == "__main__":
    main()
