# Audio vocabulary (matches templates/audio_generic; update when LIB, BEDS or PRESETS change)

Use these names in `story.json` `scenes[].events[].sfx`, `scenes[].ambience`, `audio.music[].preset`. Unknown names fail the Level 1 gate.

## SFX events: `{"f": frame | "t": seconds, "sfx": name, "gain": dB, "p": pan -1..1, + params}`

| name | params (default) | naive LU vs voice |
|---|---|---|
| boots | n (4), every (0.5 s) | -9 |
| march | dur (4), bpm (120), i0/i1 intensity (1), width (.5) | -8 |
| footstep | scuff (.5) | -14 |
| snap | - | -4 |
| crack | - | -6 |
| tear | dur (.8) | -6 |
| splash | - | -4 |
| thump | - | -9 |
| hammer | big (1) | -7 |
| squeak | a (1), fwd (true) | -14 |
| clink | - | -14 |
| creak | dur (.8) | -12 |
| groan | dur (3) | -9 |
| rattle | dur (1) | -12 |
| whoosh | dur (.6) | -11 |
| swoosh_long | dur (.8) | -12 |
| flash | - | -5 |
| oof | kind (oof|ugh|oh|ow) | -8 |
| whoa | - | -8 |
| cheer | dur (3.4), voices (24) | -6 |
| murmur | dur (5), voices (18) | -10 |
| applause | dur (3) | -9 |

## Ambience beds: `scenes[].ambience` (default by `light`: day->day, golden->golden). Consecutive scenes with the same bed share one bed.

`day`, `golden`, `water`, `wind`, `night`, `town`, `none`

## Music presets: `audio.music[] = {scenes:[first,last] | scene:id | a,b (s), preset, bpm, key, mode, seed, level_lu (default -10 LU vs voice), section}`

| preset | feel | default bpm |
|---|---|---|
| march | tuba oom-pah, snare, fife + glock melody | 120 |
| waltz | 3/4 music box, plucked bass, vibes | 90 |
| tense | pad drone, timpani heartbeat, snare roll into the end | 72 |
| light | walking pizzicato bass, brushes, lazy vibes | 100 |
| silence | no music for that range | - |

`key`: C, Db, D, Eb, E, F, Gb, G, Ab, A, Bb, B. `mode`: major | minor. Same inputs give identical music (seeded).

## Automatic SFX
- `audio.auto_whoosh` (default true): a whoosh at every scene start; heavier `swoosh_long` when the scene has `xfade`. A hand-placed whoosh/flash within 0.25 s suppresses it.
- To add a sound: add one line to `LIB` in `sfx_lib.py` (or a bed to `BEDS`), then update this file.
