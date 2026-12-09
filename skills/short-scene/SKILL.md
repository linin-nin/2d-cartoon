---
name: short-scene
description: Level 2 of cartoon-2d-short. Builds a flat 2D scene (React/SVG in Remotion) from story.json in the plugin's stick-kid style: big round heads with expressions, clean one-piece shirts whose sleeves follow the arms, indoor/outdoor places, props, slow camera, crossfades. Use for the visual composition, staging, expressions, shot/camera tweaks or timing.json export. Does not touch audio. No 3D.
---

PLUGIN = plugin root (two folders above this skill folder).

# Level 2: 2D scene (stick-kid style)

Input: `story.json`. Output: `src/videos/<name>/` + a registered composition + `timing.json` (the only thing Level 3 reads from here). No 3D, three.js or asset files: everything is drawn in SVG from `story.json`.

1. **Bootstrap:** `python PLUGIN/tools/init_2d.py <project> <name>` copies `PLUGIN/templates/scene2d/` (Short2D, Background, Character, Props, Bubble, theme, types) into `src/videos/<name>/`, copies `story.json` and, if it exists, `voice/words.json` (lip sync) next to them, and registers the composition (id `<Name>Short`, 1080x1920, 30 fps). If `src/Root.tsx` already exists it prints the line to add. Needs `npm i` from `PLUGIN/package.json`. Re-run it after any `story.json` edit or after Level 3 makes `voice/words.json`; it never overwrites code you edited.
2. **The house style** (keep it): thin dark ink (`#3a2a2e`, 9 px), flat muted colours, outline-free clouds. Characters are stick kids: big round head with ears, white eyes with pupils and eyebrows, cheeks, a T-shirt drawn as ONE silhouette with its sleeves (no seam lines; sleeves rotate with the upper arm and the arm comes out of the cuff), thin ink limbs, oval shoes. Never go back to bean characters.
3. **Driven by `story.json`, no code edits for a first cut:**
   - `characters[].look` keywords pick the drawing: `kid/child/little/younger` (smaller, hair tuft), `cap` / `backwards cap`, `ponytail`, `bun`, `bald`, `glasses`, `moustache`, `tie`, `apron`, `dress`, `striped`, colours like `yellow striped T-shirt`, `red cap`, `brown hair`. Unlisted colours come from the id.
   - `characters[].style` overrides any field (`skin, hair, hairColor, shirt, stripes, scale, cap, glasses, moustache, tie, apron, dress`); `"style": {"base": "kid", ...}` starts from another character (the same person grown up).
   - `place` text -> backdrop: bedroom, living room (sofa), dining (window, clock), office (sunset window), street (red-tiled shop; `stage.sign` = gift | pizza | none), park, water (river + iron bridge), else field. Indoor words: room, home, house, kitchen, desk...
   - `light` day|golden|night (moon, stars, dimmed rooms; pair with `"ambience": "night"`); `camera_hint` push in | pull out | pan left | pan right (default tiny push); `crowd` march|walk|run makes the cast walk.
   - `cast` (max 3) evenly spaced, looking towards the middle; scene `mood` sets everyone's face. Solo shots are framed 1.25x tighter.
   - Mouths: the speaking line is found per frame; with `words.json` the mouth opens only on real words (without it, on estimated word times, closing between words).
   - **Life is automatic** (no staging needed): breathing, a slow weight shift, uneven blinks, listeners turn their eyes to whoever talks, lean in and nod when a line lands; speakers tilt their head, raise their brows, lean into exclamations and glance at the camera now and then. The camera drifts a little towards the speaker in group shots. A mood change gives a small head "take" (and a hop for happy/excited/surprised/laugh). Mood marks in ink: anger puffs, sweat drop (worried/jealous), tear (sad), surprise lines, sparkle (excited), z (tired).
   - **Gestures from the words**: greetings (hi, hey, hello, bye) wave; look/there/this/see/here points at that word; a line ending in `!` opens both arms; `?` ends in a shrug with a head tilt; other lines get a talking hand. One-arm gestures use the arm on the side the character faces.
   - **Speech bubbles** above each on-screen speaker (narrator lines are voice-over, no bubble). The words appear in time with the voice, the tail points at the speaker's head, and `Bubble.tsx` lays them out in screen space so they never cover a head, a tall prop (cart, hearts) or another bubble (it slides sideways, climbs, or shrinks the font). A `!` line with an angry/excited/surprised face (or ALL CAPS) gets a burst bubble. Turn off with `"bubbles": false` on `meta`, a scene or a line. Keep lines short (under ~12 words) so a bubble stays two or three rows.
   - Per line: `"mood"` (speaker's face while saying it) and `"gesture"` override the automatic choice.
4. **Optional staging per scene** (`scene.stage`, all optional, frames are absolute like SFX events):
   ```json
   "stage": { "zoom": 1.3, "sign": "pizza",
     "actors": [{ "id": "kid", "x": 540, "mood": "happy", "moods": [[640, "sad"]], "gaze": 1,
                  "arms_up": true, "shake_at": [695, 870], "slump_at": 1136,
                  "gestures": [[700, "hips"], [760, "down"]], "hop_at": [650] }],
     "props": ["table", {"name": "meat", "f": 369}, {"name": "cart", "label": "$2.50"}, {"name": "coin", "f": 470}] }
   ```
   Moods: happy, smug, sad, angry, jealous, stern, tired, neutral, surprised, excited, worried, laugh. Gestures: talk, wave, point, reach (one arm), open, shrug, hips, up, cheer, down (both arms); each blends in over ~8 frames. `gaze` fixes the eyes (default: follow the talker). Props: gift, hearts (pop at `f`), table, meat (lands at `f`), cart (`label` price), coin (lands at `f`), sofa, desk (hides the legs), cones (in the raised hands), bags, flash (white flash at scene start), bowl (`label: "empty"`), cat (`x`, `s`, `face` -1/1, `state` or timed `states`: cute | happy | eat | meow | sad | neutral; `fat` 0..1 belly, `grow` = frame it puffs up; `meow` shows a comic MEOW!). Put a prop's `f` on the SFX frame that sounds it. `arms_up` lifts the arms smoothly over ~10 frames.
5. **Customise only when asked:** `Props.tsx` (new prop; add its box to the bubble obstacles in Short2D if it is tall), `Background.tsx` (new place), `Character.tsx` (new hair/accessory, arm poses in `armPose`), `Bubble.tsx` (bubble look), `theme.ts` (palette, keywords, camera). Keep `Short2D.tsx` as the glue. Extend, do not replace, the style.
6. **Export the contract:** after the voice is timed, fill scene `a`/`b` (and event `f`) in `story.json`, re-run `init_2d.py`, then `python PLUGIN/tools/story_validate.py story.json --emit-timing timing.json`. Level 3 reads `timing.json`, never the scene code; `stage` is never passed to audio.
7. **Look check (cheap):** `npx remotion still src/index.ts <Comp> out/<name>/f.png --frame <n>` for one frame per scene (add `--browser-executable=<chrome-headless-shell>` if Remotion cannot download its browser). No captions or labels in the video; speech bubbles are the only text. Check one frame per line: each bubble sits over its own speaker and covers nothing.
