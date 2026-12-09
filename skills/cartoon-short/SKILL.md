---
name: cartoon-short
description: Router for the cartoon-2d-short plugin. Use when the user wants a whole 2D cartoon story video (flat SVG characters, Remotion) as a 9:16 YouTube Short / TikTok / Reel or a 16:9 long-form YouTube video or says "use the cartoon short skill". Picks the level(s) needed and hands off; for a single task use that level's skill directly.
---

# Cartoon 2D short: router

Four independent levels. First pick the format with the user (`story.json` `meta.format`): **portrait** 9:16 for YouTube Shorts, TikTok and Reels (55-70 s); **landscape** 16:9 for long-form YouTube and storytelling (any length); or **both** cuts of one story. Default: portrait. Run only the level(s) the request needs, in order. Never load a later level's files early.

| Level | Skill | Input -> output |
|---|---|---|
| 1 Story | `short-story` | topic -> `story.json` (+ `SCRIPT.md`) |
| 2 Scene | `short-scene` | `story.json` -> simple 2D Remotion composition `src/videos/<name>/` |
| 3 Audio | `short-audio` | `story.json` + `timing.json` + voice -> `audio/mix.wav` |
| 4 Render+QA | `short-render-qa` | composition + `mix.wav` -> `final.mp4` |

Levels 2 and 3 may run in parallel once `story.json` has frame timings: they share only `story.json` and `timing.json`, never code.

## Project layout (PLUGIN = folder holding `.claude-plugin/`)
```
<project>/story.json  timing.json  SCRIPT.md
<project>/voice/voice.wav  words.json
<project>/audio/mix.wav  .state.json        (engine: PLUGIN/templates/audio_generic)
<project>/src/videos/<name>/                (created by PLUGIN/tools/init_2d.py from templates/scene2d)
```

## Rules for every level
- Copy from PLUGIN/templates, never edit them. The scene is 2D only: do not add three.js, 3D models or post-processing.
- Read only the files named by the level's skill. `templates/audio/cues.md` (50 KB, generated) is grep-only.
- Save after every step. After the script is approved, "just do it".
- Fixed user rules: no captions or labels in the video (dialogue bubbles only when the user asks for them), English only, one steady voice tone, jokes are researched real facts, mix music +3 dB / SFX -6 dB / voice unchanged, final 2K (1440x2560 for 9:16, 2560x1440 for 16:9).
- Story, characters and voice are always original.
