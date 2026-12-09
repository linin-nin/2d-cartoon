---
name: short-story
description: Level 1 of cartoon-2d-short. Writes the ~55-70 s short script, dialogue, scenes, characters and timing as a structured story.json. Use for "write the story/script for a cartoon short", or before any scene or audio work when no story.json exists.
---

PLUGIN = plugin root (two folders above this skill folder).

# Level 1: Story generation

Output: `story.json` (shape: `PLUGIN/schema/story.example.json`) and a readable `SCRIPT.md` (style: `PLUGIN/templates/SCRIPT_example.md`). Read nothing else.

1. **Facts.** One surprising true story with a physical cause and effect and an everyday analogy. Put each fact with its source in `facts[]`.
2. **Script.** ~3.7 words/s. Beats: hook (absurd fact, one line) -> setting -> escalation (3-4 beats) -> snap -> deadpan "Luckily / Unluckily" -> one physics idea via an everyday analogy -> consequence -> callback twist. Never describe what the viewer already sees. Jokes are real facts.
3. **Structure.** Split into `scenes[]`: `id`, `light` (day|golden), `crowd`, `place`, `lines[]` (`id`, `speaker`, `text`), `events[]` (SFX: `{"f":frame,"sfx":name}`; names in `short-audio/reference/vocabulary.md`, only open it when placing sounds), optional `ambience`, `camera_hint` (push in | pull out | pan left | pan right), `cast` (character ids on screen, max 3) and `place`/`crowd` (backdrop and walking); and `audio.music[]` (a preset per scene range). Define `characters[]` (id, role, look); write `look` with drawing keywords (kid/adult, hair: tuft, cap, ponytail, bun, bald; glasses, moustache, tie, apron, dress; colours like "yellow striped T-shirt"), see `short-scene`. Scene frames `a`/`b` stay empty until the voice is timed (Level 3 step 1), then fill them.
4. **Gate.** `python PLUGIN/tools/story_validate.py story.json` must show no ERROR (checks facts have sources, speakers exist, scenes contiguous, events inside their scene, words vs 55-70 s). Show the user the script and wait for approval; this is the only mandatory pause.

Stable `line.id`s matter: Level 3 re-generates voice only for lines whose text changed. Keep ids when editing.

Verbatim original steps: `reference/original-steps-1-2.md`.
