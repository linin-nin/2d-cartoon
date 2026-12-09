# Data-driven SFX for any story: event name (from timing.json) -> existing generator in ../audio/sfx_gen.py.
# Adding a sound = adding one line to LIB. Unknown names are reported by cues(), never silently skipped.
import os, sys, math
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio"))
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise)
import sfx_gen as G

SFX_DB = -6.0   # standard mix: events sit 6 dB under their naive level (beds are not reduced)


def _mono(x):
    x = np.asarray(x, float)
    return x if x.ndim == 1 else x.mean(0)


def _ret(x, a=0.0):
    return (x, a) if not isinstance(x, tuple) else x


def _boots(e, r):
    n, every = int(e.get("n", 4)), float(e.get("every", 0.5))
    y = np.zeros(ns(every * n + 0.3))
    for k in range(n):
        b = G.boot(r, 1.0)
        i = ns(k * every); y[i:i + len(b)] += b[: len(y) - i]
    return y, 0.0


def _march(e, r):
    """crowd marching for e['dur'] s: one stomp per beat, intensity i0 -> i1 (bpm default 120)"""
    dur, q = float(e.get("dur", 4)), 60.0 / float(e.get("bpm", 120))
    i0, i1 = float(e.get("i0", 1.0)), float(e.get("i1", 1.0))
    out = np.zeros((2, ns(dur + 0.6)))
    for k in range(int(dur / q) + 1):
        inten = i0 + (i1 - i0) * min(1.0, k * q / max(dur, 1e-6))
        x, pre = G.column_stomp(r, inten, k % 2, width=float(e.get("width", 0.5)), boom_gain=0.6)
        place(out, x, k * q - pre)
    return out, 0.0


def _murmur(e, r):
    dur, voices = float(e.get("dur", 5)), int(e.get("voices", 18))
    n = ns(dur); out = np.zeros((2, n))
    for v in range(voices):
        k = r.uniform()
        base, scale = ((r.uniform(95, 140), r.uniform(0.95, 1.05)) if k < 0.45 else
                       (r.uniform(175, 235), r.uniform(1.12, 1.2)) if k < 0.85 else (r.uniform(260, 330), r.uniform(1.25, 1.35)))
        y = lp(G.babble(dur, r, base, scale, r.uniform(3.6, 4.8), r.uniform(0.55, 0.8), fmax=3400), r.uniform(2200, 3600), 1) * r.uniform(0.3, 1.0)
        out += pan(y, r.uniform(-0.85, 0.85))
    return fades(out, 0.25, 0.8), 0.0


def _cheer(e, r):
    dur = float(e.get("dur", 3.4)); n = ns(dur); t = np.arange(n) / SR; out = np.zeros((2, n))
    for v in range(int(e.get("voices", 24))):
        kid = v % 6 == 5
        base = r.uniform(270, 340) if kid else (r.uniform(105, 160) if v % 2 else r.uniform(180, 250))
        h = G.hurrah(r, base * r.uniform(0.97, 1.05), 1.3 if kid else (1.0 if v % 2 else 1.15), kid)
        place(out, pan(lp(h, 4000, 1) * r.uniform(0.35, 1.0), r.uniform(-0.9, 0.9)), r.uniform(0.25, min(1.1, dur * 0.4)))
    out += G.applause(dur, r, 40, np.interp(t, [0, dur * .12, dur * .3, dur * .55, dur], [0, .5, 1, .75, 0])) * 0.9
    return fades(out, 0.05, 0.5), 0.0


def _flash(e, r):
    dur = 0.75; y = G.whoosh(dur, r, 0.33, 500, 4200, 0.9, 0.09, 0.4); t = tt(dur)
    boom = np.where(t > 0.33, np.exp(-(t - 0.33) / 0.12) * np.sin(2 * np.pi * 62 * (t - 0.33)), 0) * 0.8
    return widen(y + boom, r, 12, 0.9), 0.33


# name: (builder(e, r) -> (audio, anchor_s), naive LU vs voice, lowpass Hz or None, reverb send)
LIB = {
    "boots":    (_boots, -9, None, 0.12),
    "march":    (_march, -8, 6000, 0.15),
    "footstep": (lambda e, r: (G.stroll_step(r, float(e.get("scuff", 0.5))), 0.0), -14, None, 0.1),
    "snap":     (lambda e, r: (G.bolt_snap(r), 0.0), -4, None, 0.2),
    "crack":    (lambda e, r: (G.wood_crack(r), 0.0), -6, None, 0.15),
    "tear":     (lambda e, r: (G.timber_tear(r, float(e.get("dur", 0.8))), 0.0), -6, None, 0.15),
    "splash":   (lambda e, r: (G.splash_big(r), 0.0), -4, None, 0.2),
    "thump":    (lambda e, r: (G.push_thump(r), 0.0), -9, None, 0.1),
    "hammer":   (lambda e, r: (G.hammer_hit(r, float(e.get("big", 1.0))), 0.0), -7, None, 0.12),
    "squeak":   (lambda e, r: (G.swing_squeak(r, float(e.get("a", 1.0)), bool(e.get("fwd", True))), 0.0), -14, None, 0.1),
    "clink":    (lambda e, r: (G.clink(r), 0.0), -14, None, 0.12),
    "creak":    (lambda e, r: (G.creak(float(e.get("dur", 0.8)), r, 110, 180), 0.0), -12, None, 0.12),
    "groan":    (lambda e, r: (G.chain_groan(float(e.get("dur", 3)), r, 0.4, 1.0, 22, 40), 0.0), -9, None, 0.12),
    "rattle":   (lambda e, r: (G.rattle(float(e.get("dur", 1.0)), r), 0.0), -12, None, 0.1),
    "whoosh":   (lambda e, r: (G.whoosh(float(e.get("dur", 0.6)), r, 0.09, 330, 2000, 0.8, 0.18, 0.15), 0.09), -11, None, 0.12),
    "swoosh_long": (lambda e, r: (G.whoosh(float(e.get("dur", 0.8)), r, 0.32, 300, 1600, 0.9, 0.22, 0.1), 0.32), -12, None, 0.15),
    "flash":    (_flash, -5, None, 0.2),
    "oof":      (lambda e, r: (G.oof(r, e.get("kind", "oof")), 0.0), -8, None, 0.15),
    "whoa":     (lambda e, r: (G.whoa(r), 0.0), -8, None, 0.15),
    "cheer":    (_cheer, -6, 5000, 0.35),
    "murmur":   (_murmur, -10, 3600, 0.35),
    "applause": (lambda e, r: (G.applause(float(e.get("dur", 3)), r, 36), 0.0), -9, 5000, 0.3),
}


# ---- ambience beds (integrated LU vs voice, not reduced by the -6 dB rule)
def _bed_day(dur, r, river=0.5):
    n = ns(dur); x = G.breeze(dur, r, 1.0, 0.15, 850)
    x += st(bp(colored(n, r, 0.8), 180, 1800, 1) * river * (0.8 + 0.2 * smooth_noise(n, r, 0.3)))
    x += pan(G.bird_chirps(dur, r, 0.45, "sparrow") * 0.08, 0.5) + pan(G.bird_chirps(dur, r, 0.3, "sparrow") * 0.05, -0.6)
    return x


def _bed_golden(dur, r):
    n = ns(dur); x = G.breeze(dur, r, 0.7, 0.1, 650)
    x += st(lp(bp(colored(n, r, 0.8), 150, 1400, 1), 1200) * 0.35)
    x += pan(G.bird_chirps(dur, r, 0.35, "blackbird") * 0.06, -0.5) + widen(G.crickets(dur, r, 3) * 0.008, r, 9, 1.0)
    return x


BEDS = {  # name: (builder(dur, r), integrated LU vs voice)
    "day": (_bed_day, -30), "golden": (_bed_golden, -29),
    "water": (lambda d, r: st(G.water_bed(d, r, 1.0, 0.9)), -19),
    "wind": (lambda d, r: G.breeze(d, r, 1.0, 0.2, 700), -32),
    "night": (lambda d, r: st(G.crickets(d, r, 5) * 0.03) + G.breeze(d, r, 0.5, 0.1, 500), -30),
    "town": (lambda d, r: _bed_day(d, r, 0.3) + pan(G.babble(d, r, 150, 1.0, 4.0, 0.5, fmax=3000) * 0.02, 0.0), -29),
    "none": (None, 0),
}
DEFAULT_BED = {"day": "day", "golden": "golden"}


class Cue:
    def __init__(self, t, name, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12):
        self.t, self.name, self.gen, self.naive, self.kind, self.p, self.lpf, self.send = t, name, gen, naive, kind, p, lpf, send
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra


def cues(T):
    """T = timing dict (fps, total_frames, scenes[], events[], audio opts). Returns (cues, problems)."""
    fps = T["fps"]; C, bad = [], []
    R = rng(int(T.get("seed", 7)))
    sub = lambda: rng(int(R.integers(1 << 30)))
    for e in T.get("events", []):
        name = e.get("sfx")
        t = e["t"] if "t" in e else e["f"] / fps
        if name not in LIB:
            bad.append(f"unknown sfx '{name}' at {t:.2f}s (known: {', '.join(sorted(LIB))})"); continue
        fn, naive, lpf, send = LIB[name]
        r = sub()
        C.append(Cue(t, name, (lambda e=e, r=r, fn=fn: _ret(fn(e, r))), naive, "event", float(e.get("p", 0.0)), float(e.get("gain", 0.0)),
                     e.get("lpf", lpf), send))
    scenes = T.get("scenes", [])
    if T.get("auto_whoosh", True):   # camera-move / crossfade whoosh at every scene boundary unless the story already has one there
        have = [c.t for c in C if c.name in ("whoosh", "swoosh_long", "flash")]
        for s in scenes[1:]:
            t = s["a"] / fps
            if any(abs(t - h) < 0.25 for h in have): continue
            name = "swoosh_long" if s.get("xfade") else "whoosh"
            fn, naive, lpf, send = LIB[name]; r = sub()
            C.append(Cue(t, name, (lambda r=r, fn=fn: _ret(fn({}, r))), naive, "event", 0.0, 0.0, lpf, send))
    # beds: one per run of scenes with the same ambience
    runs = []
    for s in scenes:
        b = s.get("ambience") or DEFAULT_BED.get(s.get("light"), "day")
        if b not in BEDS: bad.append(f"scene {s.get('id')}: unknown ambience '{b}' (known: {', '.join(BEDS)})"); b = "none"
        if runs and runs[-1][0] == b: runs[-1][2] = s["b"] / fps
        else: runs.append([b, s["a"] / fps, s["b"] / fps])
    for k, (b, a, z) in enumerate(runs):
        builder, lu = BEDS[b]
        if builder is None: continue
        pad_in = 0.0 if k == 0 else 0.4
        t0, dur = a - pad_in, z - a + pad_in + (0.4 if k < len(runs) - 1 else 0.0)
        C.append(Cue(t0, "amb_" + b, (lambda builder=builder, dur=dur, r=sub(), fi=(0.4 if k else 0.1): (fades(builder(dur, r), fi, 0.5), 0.0)),
                     lu, "bed", 0.0, 0.0, None, 0.0))
    return C, bad


def render(T, v_ref, dur, on_cue=None):
    """-> (stereo stem (2, N), cue list). Levels follow the standard mix: each event hits v_ref + naive - 6 dB."""
    N = ns(dur); out = np.zeros((2, N)); send = np.zeros(N)
    C, bad = cues(T)
    for c in C:
        x, anchor = c.gen(); x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur): x = x * dbg(v_ref + c.applied - cur)
        if c.lpf: x = lp(x, c.lpf, 1)
        t0 = c.t - anchor
        place(out, x, t0)
        if c.send > 0: G._place_mono(send, c.send * x.mean(0), t0)
    out += 0.55 * convolve_st(send, make_ir(1.1, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)]))
    out = hp(out, 25, 2); end = ns(dur - 0.12)
    if end < N: out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C, bad
