---
name: short-audio
description: Level 3 of cartoon-2d-short. Generates voiceover, SFX and music for ANY new story from story.json/timing.json, syncs them to scene timing and mixes the final track, regenerating only what changed. Use for voice, sound effects, music, mix or loudness work. Independent of scene code.
---

PLUGIN = plugin root (two folders above this skill folder).

# Level 3: Audio generation

Inputs (the only ones): `story.json`, `timing.json`, `voice/`. Never read `src/videos/*`. The engine is **data-driven**: it works for any story with no code edits.

## Always start here
`python PLUGIN/tools/audio_plan.py <project>` lists stale stages (voice per line -> words -> music | sfx -> mix). Do only what it says. Story unchanged = nothing runs. One edited line = that line's voice only. Music and SFX caches ignore the voice, so a new voice re-renders neither; only the cheap mix reruns.

## Stages
1. **Voice** (your TTS/recording, stale lines only, one steady tone) -> `voice/voice.wav`; STT with word times -> `voice/words.json` as `[{"w","s","e"}]`, hand-fixed. Then fill scene `a`/`b` in `story.json` and run `python PLUGIN/tools/story_validate.py story.json --emit-timing timing.json`. After this, `audio_plan.py <project> --commit`.
2. **Design the sound in `story.json`** (no code): per scene `events[]` (`{"f":frame,"sfx":name,...}`), optional `ambience`; `audio.music[]` presets per scene range. Names and parameters: `reference/vocabulary.md` (load only when choosing sounds). Unknown names fail the Level 1 gate.
3. **Render + mix:** `python PLUGIN/templates/audio_generic/mix_gen.py <project>` -> `audio/mix.wav` (48 kHz stereo 24-bit, exact video length, -15 LUFS, <= -2.0 dBTP so the AAC export stays under -1), stems, a 6-line `audio/report.md`. Standard mix is built in: music +3 dB (target -10 LU vs voice), SFX -6 dB, voice gain only, music ducked 3 dB under speech.
4. Need a sound that is missing: add one line to `LIB` in `templates/audio_generic/sfx_lib.py` (uses a generator from `templates/audio/sfx_gen.py`), or a new preset function in `music_lib.py`. Only that stage re-renders.

## Legacy bridge score
The original hand-tuned bridge score and SFX remain in `templates/audio/` (`mix.py`, `music.py`, `sfx.py`, `timeline.py`; `cues.md` is a 50 KB generated report: never read it). They are not needed for new stories: `dsp.py`, `instruments.py` and `sfx_gen.py` there are the shared library that `audio_generic` uses, so do not delete them.

Verbatim original steps 3 and 8: `reference/original-steps-3-8.md`.
