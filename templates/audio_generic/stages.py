# Cache keys shared by mix_gen.py and tools/audio_plan.py, so "stale" means the same thing in both.
# Keys cover ONLY audio inputs: timing.json fields + audio code. Never the scene code, never the voice for sfx/music.
import hashlib, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); LEG = os.path.join(HERE, "..", "audio")


def _h(*parts):
    m = hashlib.sha256()
    for p in parts:
        m.update(open(p, "rb").read() if isinstance(p, str) and os.path.isfile(p) else json.dumps(p, sort_keys=True, default=str).encode())
    return m.hexdigest()[:12]


def _scenes(T, keys):
    return [{k: s.get(k) for k in keys} for s in T.get("scenes", [])]


def sfx_key(T):
    return _h({"fps": T["fps"], "n": T["total_frames"], "ev": T.get("events", []), "seed": T.get("seed", 7), "aw": T.get("auto_whoosh", True),
               "sc": _scenes(T, ("id", "a", "b", "light", "ambience", "xfade"))},
              os.path.join(HERE, "sfx_lib.py"), os.path.join(LEG, "sfx_gen.py"), os.path.join(LEG, "dsp.py"))


def music_key(T):
    return _h({"fps": T["fps"], "n": T["total_frames"], "m": T.get("music", []), "sc": _scenes(T, ("id", "a", "b"))},
              os.path.join(HERE, "music_lib.py"), os.path.join(LEG, "instruments.py"), os.path.join(LEG, "dsp.py"))


def mix_key(T, project):
    v = lambda f: os.path.join(project, "voice", f)
    return _h(sfx_key(T), music_key(T), v("voice.wav"), v("words.json"), os.path.join(HERE, "mix_gen.py"))


def cache_path(project, stage, key):
    return os.path.join(project, "audio", "_cache", f"{stage}_{key}.npy")
