# Data-driven score for any story: timing.json "music" entries pick a PRESET per scene range; the notes are generated
# from key / mode / bpm / seed with the instruments of ../audio/instruments.py. Same inputs -> identical music.
#   {"scenes": [1, 3], "preset": "march", "bpm": 120, "key": "Bb", "mode": "major", "seed": 5, "level_lu": -10}
# presets: march | waltz | tense | light | silence.  (also "scene": id, or "a"/"b" in seconds)
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio"))
from dsp import SR, ns, rng, pan, place, dbg, make_ir, convolve_st, integrated, lp, hp
import instruments as I

KEYS = {"C": 0, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "Gb": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}
SCALE = {"major": [0, 2, 4, 5, 7, 9, 11], "minor": [0, 2, 3, 5, 7, 8, 10]}
PROG = {"major": [[0, 3, 4, 0], [0, 4, 5, 3], [0, 5, 3, 4]], "minor": [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 4]]}
F = I.m2f
TARGET = {"whistle": 0.0, "fife": -3.0, "glock": -6.0, "tuba": -2.5, "pah": -7.5, "snare": -5.5, "cymbal": -11.0, "stab": -3.0,
          "timpani": -5.0, "pad": -3.5, "vibes": -2.0, "musicbox": -1.5, "pluck": -4.0, "brush": -13.0, "triangle": -15.0}
SEND = {"fife": .16, "glock": .22, "tuba": .10, "pah": .18, "snare": .13, "cymbal": .16, "timpani": .18, "pad": .25, "vibes": .26,
        "musicbox": .26, "pluck": .18, "brush": .12}
SN = [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 0]   # 16th-note march pattern


class Theory:
    def __init__(self, key="C", mode="major"):
        self.root, self.sc = KEYS.get(key, 0), SCALE.get(mode, SCALE["major"])

    def note(self, deg, octave=4):        # scale degree (may exceed 0..6) -> midi
        o, d = divmod(deg, 7)
        return 12 * (octave + 1) + self.root + self.sc[d] + 12 * o

    def triad(self, d, octave=3):
        return [self.note(d + k, octave) for k in (0, 2, 4)]


def melody(th, rr, chords, beats_per_bar, rhythms, octave=5, lo=-3, hi=9):
    """seeded stepwise melody over the chords: chord tones on strong beats, ends on the tonic. -> [(beat, dur_beats, midi)]"""
    out, deg, beat = [], 4, 0.0
    for bar, ch in enumerate(chords):
        rh = rhythms[int(rr.integers(len(rhythms)))]
        pos = 0.0
        tones = [ch + k for k in (0, 2, 4)]
        for i, d in enumerate(rh):
            last = bar == len(chords) - 1 and i == len(rh) - 1
            if last: deg = 0
            else:
                step = int(rr.choice([-2, -1, -1, 0, 1, 1, 2]))
                deg = int(np.clip(deg + step, lo, hi))
                if pos % 2 == 0:   # strong beat: snap to nearest chord tone
                    deg = min((t + 7 * o for t in tones for o in (-1, 0, 1)), key=lambda t: abs(t - deg))
            out.append((beat + pos, d * 0.92, th.note(deg, octave)))
            pos += d
        beat += beats_per_bar
    return out


class Band:
    def __init__(self, N):
        self.N, self.tr = N, {}

    def add(self, name, x, t, p=0.0, g=1.0):
        if name not in self.tr: self.tr[name] = np.zeros((2, self.N))
        place(self.tr[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)


def _bars(a, b, q, bpb):  # bar start times that fit in [a, b)
    t, out = a, []
    while t + 0.5 * q * bpb <= b:
        out.append(t); t += q * bpb
    return out


def march(B, a, b, o, rr):
    th, q = Theory(o["key"], o["mode"]), 60.0 / o["bpm"]; R = lambda: rng(int(rr.integers(1 << 30)))
    prog = PROG[o["mode"]][o["seed"] % 3]; bars = _bars(a, b, q, 4)
    ch = [prog[i % 4] for i in range(len(bars))]
    for t0, d in zip(bars, ch):
        tri = th.triad(d, 3); root = th.note(d, 2)
        for beat in range(4):
            t = t0 + beat * q
            B.add("tuba", I.brass(F(root if beat % 2 == 0 else root + 7), 0.3, 0.68 * (1 if beat % 2 == 0 else .88), R(), "tuba"), t, -0.1)
            for k, m in enumerate(tri):
                B.add("pah", I.brass(F(m + 12), 0.15, 0.42, R(), "horn", scoop=-12), t + q / 2 + 0.004 * k, 0.32 - 0.12 * k)
        for s, v in enumerate(SN):
            if v:
                vv = 0.62 * {1: .5, 2: .9, 3: .95}[v] * rr.uniform(.93, 1.05)
                B.add("snare", I.snare(vv, R()), t0 + s * q / 4 + rr.normal(0, .002), 0.05)
    for beat, dur, m in melody(th, rr, ch, 4, [[1, .5, .5, 1, 1], [.5, .5, 1, 1, 1], [1, 1, 2]], 5):
        t = bars[0] + beat * q if bars else a
        if t < b: B.add("fife", I.fife(F(m), dur * q, 0.72, R()), t, 0.0); B.add("glock", I.glock(F(m + 12), 0.5, R()), t, -0.35)
    if bars: B.add("cymbal", I.cymbal(0.45, R()), a, 0.0)


def waltz(B, a, b, o, rr):
    th, q = Theory(o["key"], o["mode"]), 60.0 / o["bpm"]; R = lambda: rng(int(rr.integers(1 << 30)))
    prog = PROG[o["mode"]][o["seed"] % 3]; bars = _bars(a, b, q, 3); ch = [prog[i % 4] for i in range(len(bars))]
    for t0, d in zip(bars, ch):
        B.add("pluck", I.pluck(F(th.note(d, 2)), 0.8, R(), dur=0.9), t0, -0.05)
        for beat in (1, 2):
            for k, m in enumerate(th.triad(d, 4)):
                B.add("vibes", I.vibes(F(m), 0.22, R(), dur=0.9, damp=0.3, trem_depth=0.2), t0 + beat * q + 0.01 * k, 0.3)
    for beat, dur, m in melody(th, rr, ch, 3, [[1, 1, 1], [2, 1], [1.5, .5, 1]], 5):
        t = bars[0] + beat * q if bars else a
        if t < b: B.add("musicbox", I.musicbox(F(m), 0.6, R()), t, 0.2)


def tense(B, a, b, o, rr):
    th, q = Theory(o["key"], "minor"), 60.0 / o["bpm"]; R = lambda: rng(int(rr.integers(1 << 30)))
    dur = b - a
    B.add("pad", I.pad([F(th.note(0, 2)), F(th.note(4, 2)), F(th.note(0, 3))], dur, 0.5, R(), att=min(1.5, dur / 3), rel=0.9), a, 0.0)
    t = a
    while t < b - q:
        B.add("timpani", I.timpani(F(th.note(0, 2)), 0.7 + 0.25 * (t - a) / max(dur, 1e-6), R(), dur=1.2), t, -0.1); t += q * (1 if (t - a) < dur * .6 else .5)
    if dur > 3:
        for t_, v in I.snare_roll(b - min(3.0, dur * .4), b, 0.2, 0.65, R()):
            B.add("snare", I.snare(v, R(), dur=0.14, buzz=True), t_, 0.05)
    B.add("cymbal", I.cymbal(0.6, R()), b - 0.02, 0.0)


def light(B, a, b, o, rr):
    th, q = Theory(o["key"], o["mode"]), 60.0 / o["bpm"]; R = lambda: rng(int(rr.integers(1 << 30)))
    prog = PROG[o["mode"]][o["seed"] % 3]; bars = _bars(a, b, q, 4); ch = [prog[i % 4] for i in range(len(bars))]
    for t0, d in zip(bars, ch):
        walk = [th.note(d, 3), th.note(d + 2, 3), th.note(d + 4, 3), th.note(d + 2, 3)]
        for k in range(4):
            t = t0 + k * q
            B.add("pluck", I.pluck(F(walk[k]), 0.9 if k == 0 else 0.7, R(), dur=0.6), t, -0.05)
            B.add("brush", I.brush(0.55 if k % 2 else 0.35, R(), dur=0.42, swish=True), t - 0.05, 0.1)
        if bars: B.add("vibes", I.vibes(F(th.note(d + 4, 4)), 0.22, R(), dur=1.4, damp=0.5, trem_depth=0.2), t0 + 0.02, 0.3)
    for beat, dur, m in melody(th, rr, ch, 4, [[1.5, .5, 1, 1], [1, 1, 2], [.5, 1, .5, 2]], 5):
        t = bars[0] + beat * q + (0.04 if int(beat) % 2 else 0.0) if bars else a   # lazy swing
        if t < b: B.add("vibes", I.vibes(F(m), 0.4, R(), dur=max(1.0, dur * q + .6), damp=dur * q + .3), t, 0.0)


PRESETS = {"march": march, "waltz": waltz, "tense": tense, "light": light, "silence": None}
DEFAULT_BPM = {"march": 120, "waltz": 90, "tense": 72, "light": 100}


def sections(T):
    """-> ([(name, a, b, level_lu, opts)], problems) resolved from timing.json music[] against the scene spans"""
    fps, sc = T["fps"], {s["id"]: s for s in T["scenes"]}; out, bad = [], []
    for i, m in enumerate(T.get("music", [])):
        p = m.get("preset", "light")
        if p not in PRESETS: bad.append(f"music[{i}]: unknown preset '{p}' (known: {', '.join(PRESETS)})"); continue
        ids = m.get("scenes") or [m.get("scene")]
        try:
            a = sc[ids[0]]["a"] / fps if "a" not in m else m["a"]; b = sc[ids[-1]]["b"] / fps if "b" not in m else m["b"]
        except KeyError as e:
            bad.append(f"music[{i}]: scene {e} not in story"); continue
        o = dict(bpm=m.get("bpm", DEFAULT_BPM.get(p, 100)), key=m.get("key", "C"), mode=m.get("mode", "major"), seed=int(m.get("seed", i + 1)))
        out.append((m.get("section", f"{p}{i + 1}"), a, b, float(m.get("level_lu", -10)), p, o))
    return out, bad


def build(T, dur):
    """-> (Band, sections). Each section is composed alone, gated to its span (0.25 s ring-out), then summed."""
    N = ns(dur); band = Band(N); secs, bad = sections(T)
    for name, a, b, lu, p, o in secs:
        if PRESETS[p] is None: continue
        sec = Band(N); PRESETS[p](sec, a, b, o, rng(1000 + o["seed"] * 7 + int(a * 10)))
        env = np.zeros(N); i0, i1, i2 = ns(max(0, a - 0.01)), ns(b), min(N, ns(b + 0.25))
        env[i0:i1] = 1.0
        if i2 > i1: env[i1:i2] = np.linspace(1, 0, i2 - i1)
        for k, x in sec.tr.items():
            if k not in band.tr: band.tr[k] = np.zeros((2, N))
            band.tr[k] += x * env[None, :]
    return band, secs, bad


def render(band, ref=-20.0):
    hall = make_ir(1.5, 7, pre=0.018, hf=1.4); N = band.N
    dry, wet = np.zeros((2, N)), np.zeros((2, N))
    for k, x in band.tr.items():
        if not np.any(x): continue
        L = integrated(x)
        if not np.isfinite(L): continue
        x = x * dbg(ref + TARGET.get(k, -6) - L); dry += x; wet += SEND.get(k, .15) * x
    return hp(dry + 0.7 * convolve_st(wet.mean(0), hall), 30, 2)
