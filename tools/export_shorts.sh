#!/usr/bin/env bash
# L4 export: mux Remotion video (its audio track is silent) with mix.wav, then verify the format by orientation:
#   9:16 portrait  -> YouTube Shorts / TikTok / Reels check (vertical 9:16, <= 180 s)
#   16:9 landscape -> long-form YouTube check (horizontal 16:9, no length limit)
# Usage: export_shorts.sh video.mp4 mix.wav out.mp4
set -euo pipefail
V="$1"; A="$2"; O="$3"
ffmpeg -y -v error -i "$V" -i "$A" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "$O"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of default=nw=1 "$O"
IFS=, read -r W H < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$O")
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$O")
python3 - "$W" "$H" "$D" <<'PY'
import sys; w,h,d=int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3])
if h > w:
    ok = abs(h/w-16/9) < 0.02 and d <= 180
    print("SHORTS", "OK" if ok else "FAIL", f"{w}x{h} (need 9:16 vertical), {d:.1f}s (<=180s)")
else:
    ok = abs(w/h-16/9) < 0.02
    print("LANDSCAPE", "OK" if ok else "FAIL", f"{w}x{h} (need 16:9 horizontal), {d:.1f}s (long-form YouTube)")
sys.exit(0 if ok else 1)
PY
