#!/usr/bin/env python3
"""L3 planner: says which audio stages are stale so nothing is regenerated needlessly.
Stages: voice (per line) -> words -> music | sfx -> mix.  Keys cover only audio inputs (story lines, timing.json, voice files,
audio code), never scene code. music/sfx keys ignore the voice; a new voice re-renders neither.
Usage: audio_plan.py <project> [--commit]   (--commit after voice/words are done, to record their hashes)
Default engine: templates/audio_generic (data-driven, any story). Project layout:
  story.json timing.json voice/{voice.wav,words.json} audio/{_cache/,mix.wav,mix.key,.state.json}"""
import hashlib, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); GEN = os.path.join(HERE, "..", "templates", "audio_generic")
sys.path.insert(0, GEN); import stages
P = sys.argv[1]; commit = "--commit" in sys.argv; j = lambda *a: os.path.join(P, *a)
fh = lambda f: hashlib.sha256(open(f, "rb").read()).hexdigest()[:16] if os.path.isfile(f) else "missing"
S = json.load(open(j("story.json"), encoding="utf-8"))
vset = json.dumps(S.get("audio", {}).get("voice", {}), sort_keys=True)
lines = {ln.get("id", f"s{sc['id']}l{k}"): hashlib.sha256((ln["speaker"] + "|" + ln["text"] + vset).encode()).hexdigest()[:16]
         for sc in S["scenes"] for k, ln in enumerate(sc.get("lines", []))}
sp = j("audio", ".state.json"); old = json.load(open(sp)) if os.path.exists(sp) else {"lines": {}, "voice_wav": None}
cur_voice = fh(j("voice", "voice.wav")); stale, why = {}, {}
def mark(s, bad, reason): stale[s] = bool(bad); why[s] = reason if bad else ""
changed = [k for k, v in lines.items() if old["lines"].get(k) != v]; gone = [k for k in old["lines"] if k not in lines]
mark("voice", not os.path.exists(j("voice", "voice.wav")) or changed or gone, "lines changed or voice.wav missing")
mark("words", stale["voice"] or not os.path.exists(j("voice", "words.json")) or old.get("voice_wav") != cur_voice, "voice.wav is new or words.json missing")
T = json.load(open(j("timing.json"))) if os.path.exists(j("timing.json")) else None
if T is None:
    mark("music", True, "timing.json missing: run tools/story_validate.py --emit-timing"); mark("sfx", True, "timing.json missing")
    mark("mix", True, "timing.json missing")
else:
    mark("music", not os.path.exists(stages.cache_path(P, "music", stages.music_key(T))), "music inputs changed or never rendered")
    mark("sfx", not os.path.exists(stages.cache_path(P, "sfx", stages.sfx_key(T))), "sfx inputs changed or never rendered")
    mk = open(j("audio", "mix.key")).read() if os.path.exists(j("audio", "mix.key")) else ""
    mark("mix", stale["words"] or stale["voice"] or not os.path.exists(j("audio", "mix.wav")) or mk != stages.mix_key(T, P), "voice, music, sfx or mix code changed")
print("stage  status  reason")
for s in ("voice", "words", "music", "sfx", "mix"): print(f"{s:6} {'STALE' if stale[s] else 'fresh':6}  {why[s]}")
if stale["voice"]: print(f"voice: regenerate ONLY lines {changed or 'ALL'}; removed {gone}; keep the rest of voice.wav")
nxt = []
if stale["words"]: nxt.append("STT with word times -> voice/words.json ({w,s,e}), hand-fix, fill scene a/b, re-emit timing.json")
if T and (stale["music"] or stale["sfx"] or stale["mix"]): nxt.append(f"python {os.path.normpath(os.path.join(GEN, 'mix_gen.py'))} {P}   # renders only the stale stems")
print("next:", "; ".join(nxt) or "nothing to do")
if commit:
    os.makedirs(j("audio"), exist_ok=True); json.dump({"lines": lines, "voice_wav": cur_voice}, open(sp, "w"), indent=1); print("voice/words state committed")
