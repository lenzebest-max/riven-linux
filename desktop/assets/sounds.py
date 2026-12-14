#!/usr/bin/env python3
"""RIVEN sound set, synthesised at build time (DESIGN_SYSTEM.md §7).

Short, dry, synthetic: sine/FM partials with exponential envelopes and a light
feedback-delay tail. Peak-normalised to -12 dBFS so nothing is louder than a
system notification. Writes 48 kHz 16-bit mono WAV files (PipeWire plays them
with pw-play). Usage: sounds.py <output-dir>
"""
import math
import os
import struct
import sys
import wave

RATE = 48000
# Sound packs (Add-on Center → Sounds): the same events in another timbre. Each pack writes the full set
# to <output-dir>/<pack>/; RIVEN Shell plays from there when the pack is chosen (shell.json soundPack).
STYLE = {}
PACKS = {
    "glass":   dict(transpose=5, fm_mul=0.6, decay_mul=1.3),
    "marimba": dict(transpose=-5, fm_mul=0.3, fm_ratio=4.0, decay_mul=1.8, echo=False),
    "soft":    dict(transpose=-3, fm_mul=0.1, decay_mul=0.8, attack=0.03),
    "retro":   dict(transpose=0, fm_mul=0.0, square=True, decay_mul=1.4, echo=False),
    "chime":   dict(transpose=12, fm_mul=1.4, fm_ratio=3.5, decay_mul=0.7),
    "bubble":  dict(transpose=7, fm_mul=0.2, glide=-0.5, decay_mul=2.0, echo=False),
    "scifi":   dict(transpose=0, fm_mul=3.0, fm_ratio=1.41, glide=0.3),
    "minimal": dict(transpose=17, fm_mul=0.0, decay_mul=6.0, echo=False),
    "deep":    dict(transpose=-12, fm_mul=0.5, decay_mul=0.9),
    "crystal": dict(transpose=19, fm_mul=0.9, fm_ratio=5.0, decay_mul=1.1),
}


def tone(freq, dur, amp=1.0, attack=0.004, decay=6.0, fm=0.0, fm_ratio=2.0, glide=0.0):
    freq *= 2 ** (STYLE.get("transpose", 0) / 12)
    fm *= STYLE.get("fm_mul", 1.0)
    fm_ratio = STYLE.get("fm_ratio", fm_ratio)
    decay *= STYLE.get("decay_mul", 1.0)
    attack = max(attack, STYLE.get("attack", 0))
    glide = glide + STYLE.get("glide", 0.0)
    square = STYLE.get("square", False)
    n = int(RATE * dur)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / RATE
        f = freq * (1 + glide * t / dur)
        env = min(1.0, t / attack) * math.exp(-decay * t)
        mod = fm * math.sin(2 * math.pi * f * fm_ratio * t) * math.exp(-decay * 2 * t)
        phase += 2 * math.pi * f / RATE
        v = math.sin(phase + mod)
        out.append(amp * env * ((1.0 if v >= 0 else -1.0) * 0.6 if square else v))
    return out


def mix(*parts):
    """parts: (offset_seconds, samples)"""
    length = max(int(o * RATE) + len(s) for o, s in parts)
    buf = [0.0] * length
    for o, s in parts:
        start = int(o * RATE)
        for i, v in enumerate(s):
            buf[start + i] += v
    return buf


def echo(buf, delay=0.11, feedback=0.28, taps=4):
    if STYLE.get("echo", True) is False:
        return buf
    d = int(delay * RATE)
    out = buf + [0.0] * (d * taps)
    for k in range(1, taps + 1):
        g = feedback ** k
        for i, v in enumerate(buf):
            out[i + d * k] += v * g * (0.6 if k % 2 else 1.0)
    return out


def write(path, buf, peak_db=-12.0):
    peak = max(1e-9, max(abs(v) for v in buf))
    gain = (10 ** (peak_db / 20)) / peak
    # 8 ms fade-out guard against clicks
    fade = int(0.008 * RATE)
    for i in range(fade):
        buf[-1 - i] *= i / fade
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v * gain)) * 32767)) for v in buf))


def main(outdir):
    global STYLE
    build(outdir)
    for name, style in PACKS.items():
        STYLE = style
        build(os.path.join(outdir, name), quiet=True)
    STYLE = {}
    print("sound packs:", ", ".join(PACKS))


def build(outdir, quiet=False):
    os.makedirs(outdir, exist_ok=True)
    A4 = 440.0
    note = lambda semis: A4 * 2 ** (semis / 12)
    sounds = {
        # login: rising fifth with a glassy FM shimmer, the "riven established" cue
        "login": echo(mix((0.00, tone(note(-9), 0.9, 0.7, decay=3.5, fm=1.2)),
                          (0.12, tone(note(-2), 0.9, 0.55, decay=3.5, fm=0.9)),
                          (0.24, tone(note(3), 1.1, 0.45, decay=3.0, fm=0.6)),
                          (0.00, tone(note(-21), 1.2, 0.35, attack=0.08, decay=2.5))), 0.13, 0.3),
        "logout": echo(mix((0.00, tone(note(3), 0.6, 0.5, decay=5, fm=0.6)),
                           (0.10, tone(note(-2), 0.6, 0.5, decay=5, fm=0.6)),
                           (0.20, tone(note(-9), 0.8, 0.55, decay=4, fm=0.8))), 0.12, 0.25),
        "notify": echo(mix((0.00, tone(note(8), 0.35, 0.6, decay=11, fm=1.5, fm_ratio=3.0)),
                           (0.06, tone(note(15), 0.35, 0.35, decay=12, fm=0.8))), 0.09, 0.22, 3),
        "notify-critical": mix((0.00, tone(note(0), 0.28, 0.7, decay=10, fm=2.0)),
                               (0.16, tone(note(0), 0.28, 0.7, decay=10, fm=2.0)),
                               (0.32, tone(note(-5), 0.45, 0.6, decay=8, fm=1.5))),
        "error": mix((0.00, tone(note(-14), 0.25, 0.8, decay=14, fm=3.0, fm_ratio=1.5)),
                     (0.10, tone(note(-17), 0.30, 0.7, decay=12, fm=3.0, fm_ratio=1.5))),
        "device-in": mix((0.00, tone(note(-2), 0.18, 0.6, decay=16)), (0.07, tone(note(5), 0.25, 0.6, decay=12))),
        "device-out": mix((0.00, tone(note(5), 0.18, 0.6, decay=16)), (0.07, tone(note(-2), 0.25, 0.6, decay=12))),
        "screenshot": mix((0.00, tone(2400, 0.03, 0.5, attack=0.001, decay=120, fm=4.0)),
                          (0.05, tone(1800, 0.05, 0.4, attack=0.001, decay=90, fm=4.0))),
        # alarm (Clock): a bright three-note bell phrase, played in a loop by riven-alarm-ring
        "alarm": echo(mix((0.00, tone(note(12), 0.5, 0.7, decay=5, fm=1.4, fm_ratio=3.5)),
                          (0.18, tone(note(16), 0.5, 0.6, decay=5, fm=1.2, fm_ratio=3.5)),
                          (0.36, tone(note(19), 0.9, 0.6, decay=3.5, fm=1.0, fm_ratio=3.5)),
                          (0.00, tone(note(0), 1.2, 0.3, decay=2.5))), 0.12, 0.3),
        # cipher: the underground-layer cue, a quick descending arpeggio in an odd mode
        "cipher": echo(mix(*[(i * 0.045, tone(note(n), 0.3, 0.5, decay=12, fm=1.0)) for i, n in enumerate([13, 10, 6, 1, -2])]), 0.07, 0.3),
    }
    for name, buf in sounds.items():
        write(os.path.join(outdir, name + ".wav"), buf)
    if not quiet:
        print("sounds:", ", ".join(sorted(sounds)))


if __name__ == "__main__":
    main(sys.argv[1])
