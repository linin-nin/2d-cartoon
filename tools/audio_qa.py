#!/usr/bin/env python3
"""L4 audio/video QA: loudness, clipping, missing audio, A/V sync. Needs ffmpeg/ffprobe + numpy.
Usage: audio_qa.py <final.mp4|mix.wav> [--words voice/words.json] [--events timing.json] [--fps 30] [--lufs -15]
Exit code 1 on any FAIL. Prints a <=15 line report (keep it small when pasting to a reviewer)."""
import json, subprocess, sys, re
import numpy as np
a = sys.argv; arg = lambda k, d=None: a[a.index(k) + 1] if k in a else d
f = a[1]; fps = int(arg("--fps", 30)); tgt = float(arg("--lufs", -15))
run = lambda *c: subprocess.run(c, capture_output=True, text=True)
pr = json.loads(run("ffprobe", "-v", "error", "-show_entries", "stream=codec_type,duration,width,height:format=duration", "-of", "json", f).stdout)
vs = [s for s in pr["streams"] if s["codec_type"] == "video"]; au = [s for s in pr["streams"] if s["codec_type"] == "audio"]
R, bad = [], []
def chk(ok, msg): R.append(("PASS " if ok else "FAIL ") + msg); (None if ok else bad.append(msg))
chk(bool(au), "audio stream present")
if not au: print("\n".join(R)); sys.exit(1)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-map", "0:a:0", "-ac", "2", "-ar", "48000", "-f", "f32le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, np.float32).reshape(-1, 2); sr = 48000; dur = len(x) / sr
if vs:
    vd = float(pr["format"]["duration"]); chk(abs(dur - vd) <= 1.5 / fps, f"A/V length: audio {dur:.3f}s vs container {vd:.3f}s (tol 1.5 frames)")
    w, h_ = vs[0].get("width"), vs[0].get("height"); chk(abs(max(w, h_) / min(w, h_) - 16 / 9) < 0.02, f"{'9:16 vertical' if h_ > w else '16:9 landscape'} {w}x{h_}")
e = run("ffmpeg", "-i", f, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr; t = e[e.rfind("Summary:"):]
I = float(re.search(r"I:\s+(-?[\d.]+) LUFS", t).group(1)); TP = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", t).group(1))
chk(abs(I - tgt) <= 1.0, f"integrated {I:.1f} LUFS (target {tgt} +-1)"); chk(TP <= -1.0, f"true peak {TP:.1f} dBTP (<= -1.0)")
pk = np.abs(x).max(1); hot = pk >= 0.999; runs = int(((hot[1:] & hot[:-1] & np.r_[hot[2:], False])).sum())
chk(runs == 0, f"clipping: {runs} runs of >=3 full-scale samples (max sample {pk.max():.3f})")
win = int(0.05 * sr); n = len(x) // win; rms = 20 * np.log10(np.sqrt((x[:n * win].reshape(n, win, 2) ** 2).mean((1, 2))) + 1e-9)
quiet = rms < -60; gaps, s0 = [], None
for i, q in enumerate(list(quiet) + [False]):
    if q and s0 is None: s0 = i
    if not q and s0 is not None:
        if (i - s0) * 0.05 >= 0.5: gaps.append((round(s0 * .05, 2), round(i * .05, 2)))
        s0 = None
chk(not gaps, f"dead-silence gaps >=0.5s (< -60 dBFS): {gaps[:6] or 'none'}")
wp = arg("--words")
if wp:
    W = json.load(open(wp)); W = W.get("words", W) if isinstance(W, dict) else W
    ws = lambda w: (float(w.get("s", w.get("start"))), float(w.get("e", w.get("end"))))
    miss = [f"{w.get('w', w.get('word', '?'))}@{ws(w)[0]:.2f}" for w in W if rms[min(n - 1, int(ws(w)[0] / .05)):min(n, int(ws(w)[1] / .05) + 1)].max() < -50]
    chk(not miss, f"words with no audio energy: {miss[:8] or 'none'}"); chk(ws(W[-1])[1] <= dur + 0.05, f"last word ends {ws(W[-1])[1]:.2f}s <= audio {dur:.2f}s")
tp = arg("--events")
if tp:
    ev = json.load(open(tp)).get("events", []); env = np.abs(x).max(1); off = []
    for e_ in ev:
        t0 = e_.get("t", e_.get("f", 0) / fps if "f" in e_ else None)
        if t0 is None: continue
        i0, i1 = int((t0 - 0.10) * sr), int((t0 + 0.10) * sr); seg = env[max(0, i0):i1]; pre = env[max(0, i0 - int(.3 * sr)):max(1, i0)]
        if len(seg) and seg.max() < 1.5 * (pre.mean() if len(pre) else 0) + 0.01: off.append(f"{e_.get('sfx', '?')}@{t0:.2f}")
    chk(not off, f"events without an onset within +-100ms (3 frames): {off[:8] or 'none'}  ({len(ev)} checked)")
print("\n".join(R)); sys.exit(1 if bad else 0)
