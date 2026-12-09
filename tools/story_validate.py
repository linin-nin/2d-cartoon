#!/usr/bin/env python3
"""L1 gate + L1->L3 contract. Validates story.json and (optionally) emits timing.json for the audio level.
Usage: story_validate.py story.json [--emit-timing timing.json]"""
import json, sys, re
p = sys.argv[1]; S = json.load(open(p, encoding="utf-8"))
err, warn = [], []
need = lambda c, m: err.append(m) if not c else None
for k in ("meta", "facts", "characters", "scenes"): need(k in S, f"missing '{k}'")
if err: sys.exit("\n".join(err))
M = S["meta"]; fps = M.get("fps", 30)
chars = {c["id"] for c in S["characters"]}
ids, words, prev_b = set(), 0, None
need(S["facts"] and all(f.get("source") for f in S["facts"]), "every fact needs a source")
for sc in S["scenes"]:
    i = sc.get("id"); need(i not in ids, f"duplicate scene id {i}"); ids.add(i)
    need(sc.get("light") in ("day", "golden", "night"), f"scene {i}: light must be day|golden|night")
    for cid in sc.get("cast", []): need(cid in chars, f"scene {i}: cast id {cid} is not in characters")
    need(len(sc.get("cast", [])) <= 3, f"scene {i}: cast has more than 3 characters")
    for ln in sc.get("lines", []):
        need(ln.get("speaker") in chars | {"narrator"}, f"scene {i}: unknown speaker {ln.get('speaker')}")
        words += len(re.findall(r"[\w'’-]+", ln["text"]))
    a, b = sc.get("a"), sc.get("b")
    if a is not None:
        need(b is not None and a < b, f"scene {i}: a<b required")
        if prev_b is not None: need(a == prev_b, f"scene {i}: gap/overlap with previous (a={a}, prev b={prev_b})")
        prev_b = b
        for e in sc.get("events", []):
            if "f" in e: need(a <= e["f"] < b, f"scene {i}: event {e.get('sfx')} frame {e['f']} outside {a}-{b}")
    else:
        warn.append(f"scene {i}: no frames yet (fine before the voice is timed)")
import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "templates", "audio_generic"))
try:
    import sfx_lib, music_lib
    for sc in S["scenes"]:
        for e in sc.get("events", []):
            if e.get("sfx") not in sfx_lib.LIB: err.append(f"scene {sc['id']}: unknown sfx '{e.get('sfx')}' (see short-audio/reference/vocabulary.md)")
        if sc.get("ambience") and sc["ambience"] not in sfx_lib.BEDS: err.append(f"scene {sc['id']}: unknown ambience '{sc['ambience']}'")
    for m in S.get("audio", {}).get("music", []):
        if m.get("preset", "light") not in music_lib.PRESETS: err.append(f"music: unknown preset '{m.get('preset')}'")
except Exception as ex:
    warn.append(f"vocabulary check skipped ({type(ex).__name__})")
est = words / 3.7
tot = (prev_b / fps) if prev_b else est
if not 55 <= tot <= 70: warn.append(f"duration {tot:.1f}s outside the 55-70s target")
print(f"scenes {len(ids)} | words {words} | est {est:.1f}s @3.7 w/s | timed total {tot:.1f}s")
for w in warn: print("WARN", w)
for e in err: print("ERROR", e)
if "--emit-timing" in sys.argv and not err:
    out = sys.argv[sys.argv.index("--emit-timing") + 1]
    json.dump({"fps": fps, "total_frames": prev_b, "scenes": [{k: sc.get(k) for k in ("id", "a", "b", "light", "crowd", "ambience", "xfade")} for sc in S["scenes"]],
               "events": [dict(e, scene=sc["id"]) for sc in S["scenes"] for e in sc.get("events", [])],
               "music": S.get("audio", {}).get("music", []),
               "seed": S.get("audio", {}).get("seed", 7), "auto_whoosh": S.get("audio", {}).get("auto_whoosh", True)}, open(out, "w"), indent=1)
    print("wrote", out)
sys.exit(1 if err else 0)
