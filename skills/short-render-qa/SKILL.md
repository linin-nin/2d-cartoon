---
name: short-render-qa
description: Level 4 of cartoon-2d-short. Renders the Remotion video, muxes the mix, checks audio/video sync, loudness, clipping, missing audio and frame problems, and exports the YouTube Shorts file. Use for final render, QA, or export.
---

PLUGIN = plugin root (two folders above this skill folder).

# Level 4: Render and QA

Inputs: the composition (Level 2) and `audio/mix.wav` (Level 3). Run only after `audio_plan.py` says all stages are fresh.

1. **Cheap pre-check (no render):** `python PLUGIN/tools/audio_qa.py audio/mix.wav --words voice/words.json --events timing.json` and fix FAILs first.
2. **Render:** `export TEMP=<big drive>/remotion-tmp TMP=$TEMP`, then `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333333333333333` (exactly 4/3; `1.3333` gives a 2559.94 px height and Remotion refuses it) (1440x2560; flat 2D renders far faster than the old 3D scene). Do not change render code to fix audio; fix the mix instead.
3. **Export:** `bash PLUGIN/tools/export_shorts.sh out/<name>/video.mp4 audio/mix.wav out/<name>/final.mp4` (maps `0:v:0` + `1:a:0` because Remotion writes a silent track; checks 9:16 and <= 180 s).
4. **QA the final file:**
   - audio: `python PLUGIN/tools/audio_qa.py final.mp4 --words voice/words.json --events timing.json` (sync within 1.5 frames, -15 +-1 LUFS, true peak <= -1, no clipping, no dead gaps, every word has sound, every SFX event has an onset within +-3 frames)
   - picture: `python PLUGIN/tools/shots_from_story.py timing.json out/<name>/shots.json && python PLUGIN/templates/scripts/short_qa.py final.mp4 out/<name>/qa out/<name>/shots.json` (black/white/frozen/pop frames, sheets)
5. Fix, re-run only the failing check. Report PASS/FAIL lines plus the path; do not paste contact sheets unless a check fails (then 1-3 images to one verifier).

Verbatim original steps 10-11: `reference/original-steps-10-11.md`.
