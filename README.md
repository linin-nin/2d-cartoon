# cartoon-2d-short (plugin v3)

Cartoon stories in **two aspect ratios** from one `story.json`: **9:16 portrait** (55-70 s YouTube Shorts, TikTok, Instagram Reels) and **16:9 landscape** (long-form YouTube, storytelling), in **flat 2D**: React/SVG drawn inside Remotion. All 3D generation (three.js, react-three-fiber, post-processing, Kenney 3D models, toon/ink/lens/grade shaders, look-match research) has been removed.

| Level | Skill | Reads | Writes |
|---|---|---|---|
| 1 Story | `short-story` | topic | `story.json`, `SCRIPT.md` |
| 2 Scene (2D) | `short-scene` | `story.json` | `src/videos/<name>/`, `timing.json` |
| 3 Audio | `short-audio` | `story.json`, `timing.json`, `voice/` | `audio/mix.wav` |
| 4 Render+QA | `short-render-qa` | composition, `mix.wav` | `final.mp4` |

`cartoon-short` is a thin router. Needs Node, `npm i` (remotion + react only), Python 3, ffmpeg, numpy/scipy.

## The 2D scene (stick-kid style)
`python tools/init_2d.py <project> <name>` copies `templates/scene2d/` (7 small files) and registers a 9:16 and a 16:9 composition. From `story.json` alone it draws stick-kid characters (big round heads, eyebrows and moods, one-piece shirts whose sleeves follow the arms, smooth arm raises, lip sync from `voice/words.json`), indoor and outdoor places picked from the `place` text (bedroom, living room, dining, office, street shop, park, river, field), day or golden light, a slow camera from `camera_hint`, and 6-frame crossfades. Character drawings come from the `look` keywords (kid, cap, ponytail, glasses, "yellow striped T-shirt"...) or an explicit `style`. Optional `scene.stage` adds per-actor moods, positions, arm raises, shakes and props timed to SFX frames. See `skills/short-scene/SKILL.md`.

## Aspect ratios (v3.2)
Set `meta.format` in `story.json`: `"portrait"` (9:16, default), `"landscape"` (16:9) or `"both"`. `init_2d.py` always registers both compositions, so either cut can be rendered from the same story:

| Composition | Format | Size (x 4/3 at render) | For |
|---|---|---|---|
| `<Name>Short` | 9:16 portrait | 1080x1920 (1440x2560) | YouTube Shorts, TikTok, Reels |
| `<Name>Landscape` | 16:9 landscape | 1920x1080 (2560x1440) | long-form YouTube, storytelling |

Nothing is stretched or cropped: drawings live in fixed world units and only the frame changes (`LAYOUTS` in `theme.ts`). The 16:9 frame keeps the same floor, horizon and character size and widens the set (extra shops, trees, windows, shelves), spreads the cast further apart (up to 5 actors), redraws tables, sofas and desks to span the cast, scales the camera pan to the frame, and caps every zoom so no character, raised arm or dialogue bubble leaves the safe area. Optional dialogue bubbles (`meta.bubbles` / `stage.bubbles`) are sized per format and kept on screen. Per-format staging: `stage.landscape` / `stage.portrait`. `story_validate.py`, `export_shorts.sh`, `audio_qa.py` and `short_qa.py` check each format by its own rules.

## What changed in v3.1
- Scene template redrawn in the stick-kid style (replaces the bean characters); new `Props.tsx`, indoor places, moods, `stage` staging, `style.base` look inheritance, lip sync from word times.
- Render: `--scale 1.3333333333333333` (exact 4/3; `1.3333` fails in Remotion).
- Mix ceiling -2.0 dBTP (was -1.2) so the AAC `final.mp4` passes the -1 dBTP check first time.

## What changed from v2
- Removed: `src/videos/bridge`, `templates/bridge` (3D scene), `public/` (3D models), `scripts/` (model download, 3D stills), 3D look skills/refs (`look-values`, `look-match-loop`, `gotchas-and-traps`), `references/` (3D style reports, frames, sheets), three.js dependencies (package size 20 MB -> under 0.4 MB).
- Added: `templates/scene2d/`, `tools/init_2d.py`, `tools/shots_from_story.py`; optional `cast` per scene in `story.json` (validated by `story_validate.py`).
- Unchanged: Level 1 story, Level 3 data-driven audio engine (`audio_generic`, `audio_plan.py`, `audio_qa.py`), `export_shorts.sh`, `short_qa.py`.

License: MIT (see `LICENSE`).
