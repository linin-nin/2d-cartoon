---
name: short-scene
description: Level 2 of cartoon-2d-short. Builds a flat 2D scene (React/SVG in Remotion) from story.json in the plugin's stick-kid style: big round heads with expressions, clean one-piece shirts whose sleeves follow the arms, indoor/outdoor places, props, slow camera, crossfades. Use for the visual composition, staging, expressions, shot/camera tweaks or timing.json export. Does not touch audio. No 3D.
---

PLUGIN = plugin root (two folders above this skill folder).

# Level 2: 2D scene (stick-kid style)

Input: `story.json`. Output: `src/videos/<name>/` + a registered composition + `timing.json` (the only thing Level 3 reads from here). No 3D, three.js or asset files: everything is drawn in SVG from `story.json`.

0. **Aspect ratio.** One story renders as two compositions: `<Name>Short` (9:16 portrait, 1080x1920) and `<Name>Landscape` (16:9, 1920x1080); `meta.format` names the main cut. Everything adapts with no story edits: drawings are in fixed world units and only the frame (`LAYOUTS` in `theme.ts`) changes, so characters are never stretched. Landscape widens the set with extra set pieces, spreads the cast (gaps 576/520/430 vs 360/300/285), redraws table/sofa/desk to span the cast, and scales camera pans to the frame width. Every shot is cropping-safe: a cast wider than the frame shrinks uniformly about the centre, and push-ins/zooms are capped so no head, cap, raised arm or bubble leaves the safe margin. Check stills of BOTH compositions when the story is `"both"`.
1. **Bootstrap:** `python PLUGIN/tools/init_2d.py <project> <name>` copies `PLUGIN/templates/scene2d/` (Short2D, Background, Character, Props, Bubble, theme, types) into `src/videos/<name>/`, copies `story.json` and, if it exists, `voice/words.json` (lip sync) next to them, and registers both compositions (`<Name>Short` 9:16 and `<Name>Landscape` 16:9, 30 fps). If `src/Root.tsx` already exists it prints the line to add. Needs `npm i` from `PLUGIN/package.json`. Re-run it after any `story.json` edit or after Level 3 makes `voice/words.json`; it never overwrites code you edited.
2. **The house style** (keep it): thin dark ink (`#3a2a2e`, 9 px), flat muted colours, outline-free clouds. Characters are stick kids: big round head with ears, white eyes with pupils and eyebrows, cheeks, a T-shirt drawn as ONE silhouette with its sleeves (no seam lines; sleeves rotate with the upper arm and the arm comes out of the cuff), thin ink limbs, oval shoes. Never go back to bean characters.
3. **Driven by `story.json`, no code edits for a first cut:**
   - `characters[].look` keywords pick the drawing: `kid/child/little/younger` (smaller, hair tuft), `cap` / `backwards cap`, `ponytail`, `bun`, `bald`, `glasses`, `moustache`, `tie`, `apron`, `dress`, `striped`, colours like `yellow striped T-shirt`, `red cap`, `brown hair`. Unlisted colours come from the id.
   - `characters[].style` overrides any field (`skin, hair, hairColor, shirt, stripes, scale, cap, glasses, moustache, tie, apron, dress`); `"style": {"base": "kid", ...}` starts from another character (the same person grown up).
   - `place` text -> backdrop: bedroom, living room (sofa), dining (window, clock), office (sunset window), street (red-tiled shop; `stage.sign` = gift | pizza | none), park, water (river + iron bridge), else field. Indoor words: room, home, house, kitchen, desk...
   - `light` day|golden; `camera_hint` push in | pull out | pan left | pan right (default tiny push); `crowd` march|walk|run makes the cast walk.
   - `cast` (max 3; 5 in landscape) evenly spaced, looking towards the middle; scene `mood` sets everyone's face. Solo shots are framed tighter (1.25x portrait, 1.15x landscape).
   - Dialogue bubbles (off by default; the house rule is no on-screen text): `meta.bubbles: true` or per scene `stage.bubbles`. The current line of an on-screen speaker pops in above their head (narrator lines never get one), wrapped to the format (narrow and taller in 9:16, wide and shorter in 16:9), moved beside the head and clamped inside the frame if there is no headroom; the camera keeps room for it.
   - Mouths: the speaking line is found per frame; with `words.json` the mouth opens only on real words.
4. **Optional staging per scene** (`scene.stage`, all optional, frames are absolute like SFX events):
   ```json
   "stage": { "zoom": 1.3, "sign": "pizza",
     "actors": [{ "id": "kid", "x": 540, "mood": "happy", "moods": [[640, "sad"]], "gaze": 1,
                  "arms_up": true, "shake_at": [695, 870], "slump_at": 1136 }],
     "props": ["table", {"name": "meat", "f": 369}, {"name": "cart", "label": "$2.50"}, {"name": "coin", "f": 470}] }
   ```
   Positions (`x`, prop `x`/`y`) are in portrait units (x 0..1080, y 0..1920) and are mapped into the wider 16:9 frame automatically; `x` <= 1 means a share of the frame width. Per-format overrides: `"stage": {..., "landscape": {"actors": [...], "zoom": 1.1}, "portrait": {"bubbles": false}}` replace those keys only in that cut.
   Moods: happy, smug, sad, angry, jealous, stern, tired, neutral. Props: gift, hearts (pop at `f`), table, meat (lands at `f`), cart (`label` price), coin (lands at `f`), sofa, desk (hides the legs), cones (in the raised hands), bags, flash (white flash at scene start). Put a prop's `f` on the SFX frame that sounds it. `arms_up` lifts the arms smoothly over ~10 frames.
5. **Customise only when asked:** `Props.tsx` (new prop), `Background.tsx` (new place), `Character.tsx` (new hair/accessory), `theme.ts` (palette, keywords, camera). Keep `Short2D.tsx` as the glue. Extend, do not replace, the style.
6. **Export the contract:** after the voice is timed, fill scene `a`/`b` (and event `f`) in `story.json`, re-run `init_2d.py`, then `python PLUGIN/tools/story_validate.py story.json --emit-timing timing.json`. Level 3 reads `timing.json`, never the scene code; `stage` is never passed to audio.
7. **Look check (cheap):** `npx remotion still src/index.ts <Comp> out/<name>/f.png --frame <n>` for one frame per scene, per composition you will deliver (add `--browser-executable=<chrome-headless-shell>` if Remotion cannot download its browser). No captions or labels in the video.
