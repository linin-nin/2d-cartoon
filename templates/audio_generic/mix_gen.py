#!/usr/bin/env python3
"""Generic final mix: voice (gain only) + generated score (ducked under speech, per-section level) + generated SFX,
-15 LUFS master, true peak <= -2.0 dBTP, exact video length. Stems are cached by content key (see stages.py):
unchanged inputs never re-render. Usage: mix_gen.py <project> [--force]
Needs <project>/timing.json (tools/story_validate.py --emit-timing), voice/voice.wav, voice/words.json ({"w","s","e"} list)."""
import os, sys, json, time
import numpy as np
from scipy import ndimage, signal
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import stages, sfx_lib, music_lib
from dsp import SR, ns, st, dbg, read_wav, write_wav, integrated, true_peak, fades

TARGET_LUFS, CEIL_DBTP, DUCK_DB = -15.0, -2.0, -3.0  # -2.0 leaves room for AAC overshoot (final.mp4 must stay <= -1 dBTP)
log = lambda *a: print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)
lufs = lambda x: (lambda v: v if np.isfinite(v) else -99.0)(integrated(x))


def cached(project, stage, key, fn, force):
    p = stages.cache_path(project, stage, key)
    if os.path.exists(p) and not force:
        log("cache hit", stage, key); return np.load(p).astype(np.float64)
    x = fn(); os.makedirs(os.path.dirname(p), exist_ok=True)
    for old in os.listdir(os.path.dirname(p)):                       # drop superseded keys of this stage
        if old.startswith(stage + "_"): os.remove(os.path.join(os.path.dirname(p), old))
    np.save(p, np.asarray(x, np.float32)); log("rendered", stage, key); return x


def load_voice(path, N):
    x, sr = read_wav(path)
    if sr != SR: x = signal.resample_poly(x, SR, sr, axis=-1)
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    out = np.zeros(N); out[: min(N, len(v))] = v[:N]
    return st(out), len(v) / SR


def spans_of(words, merge=0.3):
    sp = []
    for w in words:
        s, e = float(w.get("s", w.get("start"))), float(w.get("e", w.get("end")))
        if sp and s - sp[-1][1] < merge: sp[-1][1] = max(sp[-1][1], e)
        else: sp.append([s, e])
    return sp


def duck_db(spans, dur, N, depth=DUCK_DB, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000; nc = int(dur * ctrl) + 2; va = np.zeros(nc)
    for s, e in spans: va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl)); env = np.zeros(nc); e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr); env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)


def section_curve(m_d, v, secs, N):
    curve = np.zeros(N); Lv_all = lufs(v); gains = {}
    for name, a, b, lu, *_ in secs:
        seg = slice(ns(a), ns(b)); Lm, Lv = integrated(m_d[:, seg]), integrated(v[:, seg])
        Lv = Lv if np.isfinite(Lv) and Lv > Lv_all - 12 else Lv_all           # silent stretch of voice: use the global level
        gains[name] = (Lv + lu - Lm) if np.isfinite(Lm) else 0.0
        curve[seg] = gains[name]
    return ndimage.uniform_filter1d(curve, ns(0.4), mode="nearest"), gains


def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db); n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12)); La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest"); g2 = g1.copy(); idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR)); gap = ns(rel * 8); brk = np.flatnonzero(np.diff(idx) > gap)
        for a, b_ in zip(np.concatenate([[idx[0]], idx[brk + 1]]), np.concatenate([idx[brk], [idx[-1]]])):
            e = min(n, b_ + gap); seg = g1[a:e]; out = np.empty(len(seg)); g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr); out[k] = g
            g2[a:e] = out
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :], g3


def main():
    project = sys.argv[1]; force = "--force" in sys.argv
    T = json.load(open(os.path.join(project, "timing.json"), encoding="utf-8"))
    dur = T["total_frames"] / T["fps"]; N = ns(dur); out_dir = os.path.join(project, "audio"); os.makedirs(out_dir, exist_ok=True)
    words = json.load(open(os.path.join(project, "voice", "words.json"), encoding="utf-8"))
    words = words.get("words", words) if isinstance(words, dict) else words
    v, vdur = load_voice(os.path.join(project, "voice", "voice.wav"), N); v_ref = lufs(v)
    if vdur > dur + 0.05: log(f"WARNING voice is {vdur:.2f}s but the picture is {dur:.2f}s: tail cut")
    log(f"voice {v_ref:.2f} LUFS, picture {dur:.3f}s ({T['total_frames']} frames)")
    problems = []
    # music + sfx are rendered at a fixed -20 LUFS reference and scaled to the voice later: a new voice never re-renders them
    def _m():
        band, secs, bad = music_lib.build(T, dur); problems.extend(bad); return music_lib.render(band, -20.0)
    m_raw = cached(project, "music", stages.music_key(T), _m, force)
    def _s():
        x, C, bad = sfx_lib.render(T, -20.0, dur); problems.extend(bad); return x
    s_raw = cached(project, "sfx", stages.sfx_key(T), _s, force)
    secs, bad = music_lib.sections(T); problems += bad
    _, bad2 = sfx_lib.cues(T); problems += [b for b in bad2 if b not in problems]
    s_st = s_raw * dbg(v_ref + 20.0)
    m_d = m_raw * dbg(duck_db(spans_of(words), dur, N))[None, :]
    curve, gains = section_curve(m_d, v, secs, N)
    m = m_d * dbg(curve)[None, :]
    end = ns(dur - 0.03)
    if end < N: m[:, end:] *= np.linspace(1, 0, N - end)[None, :]
    mix0 = v + m + s_st; G = TARGET_LUFS - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(G)); L = lufs(y)
        if abs(L - TARGET_LUFS) < 0.02: break
        G += TARGET_LUFS - L
    y = fades(y, 0.0, 0.03); assert y.shape == (2, N)
    for name, x in (("mix", y), ("stem_voice", v * dbg(G)), ("stem_music", m * dbg(G)), ("stem_sfx", s_st * dbg(G))):
        write_wav(os.path.join(out_dir, name + ".wav"), x)
    open(os.path.join(out_dir, "mix.key"), "w").write(stages.mix_key(T, project))
    rep = [f"# Mix report", f"- length {dur:.3f}s = {N} samples @ 48 kHz stereo 24-bit",
           f"- master {lufs(y):.1f} LUFS, true peak {true_peak(y):.2f} dBTP, max limiter GR {abs(20 * np.log10(g3.min())):.2f} dB",
           f"- stems: voice {lufs(v * dbg(G)):.1f}, music {lufs(m * dbg(G)):.1f}, sfx {lufs(s_st * dbg(G)):.1f} LUFS (voice gain {G:+.2f} dB)",
           "- music sections (name, start-end s, preset, target LU vs voice, gain dB): " + "; ".join(
               f"{n} {a:.1f}-{b:.1f} {p} {lu:+.0f} {gains.get(n, 0):+.1f}" for n, a, b, lu, p, o in secs)]
    rep += [f"- PROBLEM: {p}" for p in problems]
    open(os.path.join(out_dir, "report.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep))
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
