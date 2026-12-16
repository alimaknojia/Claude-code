"""Generate calm devotional instrumental music: bansuri-style flute over a tanpura drone.

Everything is synthesized here (no samples, no model), so there is no music licence to clear.
Raag Bhupali (Sa Re Ga Pa Dha) is used: a five-note scale heard in bhajans and sounds peaceful
to listeners of every faith.

Usage: /opt/video-venv/bin/python videos/music.py <minutes> <out.wav> [seed]
"""
import math
import random
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
SA = 277.18  # C#4, a comfortable bansuri pitch
# Bhupali: Sa Re Ga Pa Dha, as semitones over Sa; two octaves plus upper Sa
SCALE = [-12 + s for s in (7, 9)] + [0, 2, 4, 7, 9] + [12 + s for s in (0, 2, 4)]
REST_NOTES = {0, 7, 12}  # phrases end on Sa or Pa


def hz(semi):
    return SA * 2 ** (semi / 12)


def flute_note(f0, f1, dur, rng):
    """One flute note sliding (meend) from f0 to f1, with vibrato and breath."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    glide = np.clip(t / min(0.18, dur * 0.4), 0, 1)
    freq = f0 + (f1 - f0) * (1 - (1 - glide) ** 3)
    vib = 1 + 0.006 * np.sin(2 * math.pi * 5.2 * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    phase = 2 * math.pi * np.cumsum(freq * vib) / SR
    tone = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.08 * np.sin(3 * phase)
    breath = np.convolve(rng.standard_normal(n), np.ones(30) / 30, "same") * 0.05
    env = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.25).clip(0)
    swell = 0.85 + 0.15 * np.sin(math.pi * t / dur)
    return (tone + breath) * env * swell


def melody(seconds, rng):
    out = np.zeros(int(seconds * SR) + SR * 4)
    pos, idx, prev = 1.5, SCALE.index(0), 0
    while pos < seconds - 4:
        # a phrase: 4-9 notes moving mostly by step, then a long resting note and a breath
        for k in range(rng.integers(4, 10)):
            idx = int(np.clip(idx + rng.choice([-2, -1, -1, 1, 1, 2, 0]), 0, len(SCALE) - 1))
            dur = rng.choice([0.6, 0.9, 0.9, 1.2, 1.8])
            note = flute_note(hz(prev), hz(SCALE[idx]), dur, rng)
            s = int(pos * SR)
            out[s:s + len(note)] += note
            pos, prev = pos + dur * 0.97, SCALE[idx]
        idx = min(range(len(SCALE)), key=lambda j: abs(j - idx) if SCALE[j] in REST_NOTES else 99)
        dur = rng.uniform(2.5, 4.0)
        note = flute_note(hz(prev), hz(SCALE[idx]), dur, rng)
        s = int(pos * SR)
        out[s:s + len(note)] += note
        pos, prev = pos + dur + rng.uniform(1.5, 3.0), SCALE[idx]
    return out[: int(seconds * SR)]


def tanpura(seconds, rng):
    notes = [SA / 2 * 1.5, SA, SA, SA / 2]  # Pa Sa Sa low-Sa
    n = int(seconds * SR)
    out = np.zeros(n)
    t = np.arange(int(5 * SR)) / SR
    k, step = 0, 1.1
    while k * step < seconds:
        f = notes[k % 4] / 2
        tone = sum((0.7 / h) * np.sin(2 * math.pi * f * h * t + rng.uniform(0, 6)) for h in range(1, 10))
        tone *= np.exp(-t / 2.8) * (1 - np.exp(-t / 0.02))
        s = int(k * step * SR)
        e = min(n, s + len(tone))
        out[s:e] += tone[: e - s]
        k += 1
    return out


def main(minutes, dest, seed=7):
    rng = np.random.default_rng(seed)
    random.seed(seed)
    secs = minutes * 60
    mix = 0.55 * melody(secs, rng) / 1.3 + 0.35 * tanpura(secs, rng) / 4
    fade = 4 * SR
    mix[:fade] *= np.linspace(0, 1, fade)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix /= np.max(np.abs(mix)) * 1.1
    dry = Path(dest).with_suffix(".dry.wav")
    with wave.open(str(dry), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    # temple-hall reverb, stereo widening, loudness for YouTube
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(dry), "-af",
                    "aecho=0.8:0.7:60|140|260:0.35|0.25|0.15,highpass=f=60,"
                    "pan=stereo|c0=c0|c1=c0,extrastereo=1.2,loudnorm=I=-16:TP=-1.5",
                    "-ar", str(SR), str(dest)], check=True)
    dry.unlink()


if __name__ == "__main__":
    main(float(sys.argv[1]), sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 7)
