# cartoon-2d-short (plugin v3)

Vertical 55-70 s cartoon story shorts for YouTube Shorts, now **flat 2D**: React/SVG drawn inside Remotion. All 3D generation (three.js, react-three-fiber, post-processing, Kenney 3D models, toon/ink/lens/grade shaders, look-match research) has been removed.

| Level | Skill | Reads | Writes |
|---|---|---|---|
| 1 Story | `short-story` | topic | `story.json`, `SCRIPT.md` |
| 2 Scene (2D) | `short-scene` | `story.json` | `src/videos/<name>/`, `timing.json` |
| 3 Audio | `short-audio` | `story.json`, `timing.json`, `voice/` | `audio/mix.wav` |
| 4 Render+QA | `short-render-qa` | composition, `mix.wav` | `final.mp4` |

`cartoon-short` is a thin router. Needs Node, `npm i` (remotion + react only), Python 3, ffmpeg, numpy/scipy.

## The 2D scene (stick-kid style)
`python tools/init_2d.py <project> <name>` copies `templates/scene2d/` (6 small files) and registers the composition. From `story.json` alone it draws stick-kid characters (big round heads, eyebrows and moods, one-piece shirts whose sleeves follow the arms, smooth arm raises, lip sync from `voice/words.json`), indoor and outdoor places picked from the `place` text (bedroom, living room, dining, office, street shop, park, river, field), day or golden light, a slow camera from `camera_hint`, and 6-frame crossfades. Character drawings come from the `look` keywords (kid, cap, ponytail, glasses, "yellow striped T-shirt"...) or an explicit `style`. Optional `scene.stage` adds per-actor moods, positions, arm raises, shakes and props timed to SFX frames. See `skills/short-scene/SKILL.md`.

## What changed in v3.2 (lively scenes)
- Characters act on their own: breathing, weight shift, natural blinks, eyes and lean follow whoever talks, listener nods, head tilts and brow lifts while talking, a "take" on mood changes, hops.
- Gestures picked from the dialogue (wave, point, open arms, shrug, talking hand) plus `stage.actors[].gestures` / `hop_at` and per-line `mood` / `gesture`.
- New moods: surprised, excited, worried, laugh; small ink mood marks (anger puffs, sweat, tear, sparkle).
- Speech bubbles (`Bubble.tsx`) above on-screen speakers, words revealed with the voice, laid out so they never cover heads, tall props or each other; burst bubbles for shouts. `"bubbles": false` turns them off.
- `src/videos/demo` (`DemoShort`): a 3-scene dialogue showing all of it. Same art style, palette and character drawings as before.

## What changed in v3.1
- Scene template redrawn in the stick-kid style (replaces the bean characters); new `Props.tsx`, indoor places, moods, `stage` staging, `style.base` look inheritance, lip sync from word times.
- Render: `--scale 1.3333333333333333` (exact 4/3; `1.3333` fails in Remotion).
- Mix ceiling -2.0 dBTP (was -1.2) so the AAC `final.mp4` passes the -1 dBTP check first time.

## What changed from v2
- Removed: `src/videos/bridge`, `templates/bridge` (3D scene), `public/` (3D models), `scripts/` (model download, 3D stills), 3D look skills/refs (`look-values`, `look-match-loop`, `gotchas-and-traps`), `references/` (3D style reports, frames, sheets), three.js dependencies (package size 20 MB -> under 0.4 MB).
- Added: `templates/scene2d/`, `tools/init_2d.py`, `tools/shots_from_story.py`; optional `cast` per scene in `story.json` (validated by `story_validate.py`).
- Unchanged: Level 1 story, Level 3 data-driven audio engine (`audio_generic`, `audio_plan.py`, `audio_qa.py`), `export_shorts.sh`, `short_qa.py`.

License: MIT (see `LICENSE`).
