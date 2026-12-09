"""Build a vertical (1080x1920) Hindi narration video from an episode JSON.

Usage: /opt/video-venv/bin/python videos/build.py videos/episodes/<slug>.json
Output: output/<slug>/<slug>.mp4, thumbnail.png, post.txt
"""
import json
import math
import os
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
FPS = 30
CHANNEL = "अच्छी बात"  # on-screen channel mark; change here
FONT_HI = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf"
FONT_HI_REG = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf"
FONT_LATIN = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"
PAUSE = 0.45  # silence after each line, seconds
ROOT = Path(__file__).resolve().parent.parent


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def duration(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        check=True, capture_output=True, text=True,
    )
    return float(out.stdout.strip())


def tts(text, voice, rate, dest):
    if dest.exists() and dest.stat().st_size > 0:
        return
    cmd = [str(Path(sys.executable).parent / "edge-tts"), "--voice", voice, f"--rate={rate}",
           "--text", text, "--write-media", str(dest)]
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    if proxy:
        cmd[1:1] = ["--proxy", proxy]
    run(cmd)


def background():
    """Warm maroon-to-saffron gradient with a soft glow, like lamplight."""
    y = np.linspace(0, 1, H)[:, None]
    top = np.array([58, 12, 22])
    bottom = np.array([196, 98, 24])
    grad = top + (bottom - top) * (y ** 1.4)[..., None]
    img = np.repeat(grad, W, axis=1).astype(np.uint8)
    base = Image.fromarray(img)
    glow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(glow).ellipse((W * 0.1, H * 0.28, W * 0.9, H * 0.72), fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    base.paste(Image.new("RGB", (W, H), (255, 214, 150)), (0, 0), glow)
    return base


def draw_diya(d, cx, cy, s=1.0):
    # flame
    d.ellipse((cx - 22 * s, cy - 95 * s, cx + 22 * s, cy - 20 * s), fill=(255, 236, 160))
    d.ellipse((cx - 11 * s, cy - 70 * s, cx + 11 * s, cy - 28 * s), fill=(255, 255, 230))
    # bowl
    d.pieslice((cx - 90 * s, cy - 60 * s, cx + 90 * s, cy + 60 * s), 0, 180, fill=(150, 62, 20))
    d.rectangle((cx - 90 * s, cy - 6 * s, cx + 90 * s, cy + 2 * s), fill=(214, 150, 60))


def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if draw.textlength(trial, font=font) <= max_w:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def centered(draw, lines, font, y, fill, gap):
    for ln in lines:
        box = draw.textbbox((0, 0), ln, font=font)
        draw.text(((W - (box[2] - box[0])) / 2 - box[0], y), ln, font=font, fill=fill)
        y += (box[3] - box[1]) + gap
    return y


def frame(bg, ep, line, dest):
    img = bg.copy()
    d = ImageDraw.Draw(img)
    f_title = ImageFont.truetype(FONT_HI, 52)
    f_main = ImageFont.truetype(FONT_HI, 88)
    f_roman = ImageFont.truetype(FONT_LATIN, 54)
    f_mark = ImageFont.truetype(FONT_HI_REG, 44)

    draw_diya(d, W / 2, 330, 1.1)
    centered(d, [ep["title_hi"]], f_title, 430, (255, 228, 180), 0)

    main = wrap(d, line["hi"], f_main, W - 160)
    roman = wrap(d, line["roman"], f_roman, W - 180)
    main_h = sum(d.textbbox((0, 0), l, font=f_main)[3] - d.textbbox((0, 0), l, font=f_main)[1] + 34 for l in main)
    roman_h = sum(d.textbbox((0, 0), l, font=f_roman)[3] - d.textbbox((0, 0), l, font=f_roman)[1] + 16 for l in roman)
    y = (H - (main_h + 60 + roman_h)) / 2 + 60
    # text shadow for legibility
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    centered(ImageDraw.Draw(shadow), main, f_main, y + 4, (0, 0, 0, 150), 34)
    img.paste(shadow.filter(ImageFilter.GaussianBlur(6)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(img)
    y = centered(d, main, f_main, y, (255, 255, 255), 34)
    centered(d, roman, f_roman, y + 60, (255, 222, 170), 16)

    centered(d, [CHANNEL], f_mark, H - 190, (255, 240, 215), 0)
    img.save(dest)


def tanpura(seconds, dest, sr=44100):
    """Quiet tanpura-like drone (Pa Sa Sa Sa), synthesized so there is no music licence to worry about."""
    sa = 138.59
    notes = [sa * 1.5 / 2, sa, sa, sa / 2]
    n = int(seconds * sr)
    out = np.zeros(n)
    t = np.arange(int(4 * sr)) / sr
    k, step = 0, 0.9
    while k * step < seconds:
        f = notes[k % 4]
        tone = sum((0.6 / h) * np.sin(2 * math.pi * f * h * t + h) for h in range(1, 9))
        tone *= np.exp(-t / 2.2) * (1 - np.exp(-t / 0.02))
        start = int(k * step * sr)
        end = min(n, start + len(tone))
        out[start:end] += tone[: end - start]
        k += 1
    out = out / np.max(np.abs(out)) * 0.9
    fade = int(2 * sr)
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(str(dest), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((out * 32767).astype(np.int16).tobytes())


def thumbnail(bg, ep, dest):
    img = bg.copy()
    d = ImageDraw.Draw(img)
    draw_diya(d, W / 2, 520, 2.0)
    f = ImageFont.truetype(FONT_HI, 150)
    lines = wrap(d, ep["title_hi"], f, W - 120)
    centered(d, lines, f, 760, (255, 255, 255), 40)
    centered(d, [CHANNEL], ImageFont.truetype(FONT_HI_REG, 60), H - 260, (255, 240, 215), 0)
    img.save(dest)


def main(ep_path):
    ep = json.loads(Path(ep_path).read_text())
    out = ROOT / "output" / ep["slug"]
    work = out / "work"
    work.mkdir(parents=True, exist_ok=True)
    bg = background()

    segs = []
    for i, line in enumerate(ep["lines"]):
        audio, png, seg = work / f"{i:02}.mp3", work / f"{i:02}.png", work / f"{i:02}.mp4"
        tts(line["hi"], ep["voice"], ep["rate"], audio)
        frame(bg, ep, line, png)
        dur = duration(audio) + PAUSE
        run(["ffmpeg", "-y", "-loop", "1", "-framerate", str(FPS), "-i", str(png), "-i", str(audio),
             "-filter_complex",
             f"[0:v]fade=in:0:8,fade=out:st={dur - 0.25:.2f}:d=0.25,format=yuv420p[v];"
             f"[1:a]apad,atrim=0:{dur:.2f},aresample=44100,aformat=channel_layouts=mono[a]",
             "-map", "[v]", "-map", "[a]", "-t", f"{dur:.2f}",
             "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", str(seg)])
        segs.append(seg)

    listing = work / "concat.txt"
    listing.write_text("".join(f"file '{s.name}'\n" for s in segs))
    voice = work / "voice.mp4"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy", str(voice)])

    total = duration(voice)
    drone = work / "drone.wav"
    tanpura(total, drone)
    final = out / f"{ep['slug']}.mp4"
    run(["ffmpeg", "-y", "-i", str(voice), "-i", str(drone), "-filter_complex",
         "[1:a]volume=0.10[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5[a]",
         "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", str(final)])

    thumbnail(bg, ep, out / "thumbnail.png")
    p = ep["post"]
    (out / "post.txt").write_text(f"TITLE:\n{p['title']}\n\nDESCRIPTION:\n{p['description']}\n\n{' '.join(p['hashtags'])}\n")
    print(f"{final}  ({total:.1f}s)")


if __name__ == "__main__":
    main(sys.argv[1])
