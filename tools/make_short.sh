#!/usr/bin/env bash
# Usage: make_short.sh <source.mp4> <start_sec> <end_sec> <title (use \n for line breaks)> <out.mp4> [captions.ass]
# Produces a 1080x1920 vertical Short: title band on top, full slide in the middle, captions + handle below.
set -euo pipefail
SRC=$1; START=$2; END=$3; TITLE=$4; OUT=$5; ASS=${6:-}
BOLD=/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf
SEMI=/usr/share/fonts/opentype/inter/Inter-SemiBold.otf
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
printf '%b' "$TITLE" > "$TMP/title.txt"
DUR=$(echo "$END - $START" | bc)
VF="[0:v]scale=1080:-2:flags=lanczos,setsar=1[slide];
color=c=0x0f3d3e:s=1080x1920:d=${DUR}:r=30[bg];
[bg][slide]overlay=0:620:shortest=1,
drawbox=x=0:y=612:w=1080:h=8:color=0x7fd1c7:t=fill,
drawbox=x=0:y=1228:w=1080:h=8:color=0x7fd1c7:t=fill,
drawtext=fontfile=${SEMI}:text='USMLE STEP 1  •  TRAP ALERT':fontcolor=0x7fd1c7:fontsize=38:x=(w-tw)/2:y=250,
drawtext=fontfile=${BOLD}:textfile=${TMP}/title.txt:fontcolor=white:fontsize=72:line_spacing=14:x=(w-tw)/2:y=330,
drawtext=fontfile=${BOLD}:text='@boardsrapidreview':fontcolor=white:fontsize=44:x=(w-tw)/2:y=1700,
drawtext=fontfile=${SEMI}:text='Full course  →  boardsrapidreview.com/courses':fontcolor=0x7fd1c7:fontsize=34:x=(w-tw)/2:y=1765"
if [ -n "$ASS" ]; then VF="$VF,subtitles=${ASS}"; fi
VF="$VF[v]"
ffmpeg -v error -y -ss "$START" -to "$END" -i "$SRC" -filter_complex "$VF" -map "[v]" -map 0:a \
  -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -r 30 -c:a aac -b:a 160k -af "loudnorm=I=-14:TP=-1.5:LRA=11" \
  -movflags +faststart "$OUT"
echo "wrote $OUT ($(du -h "$OUT" | cut -f1), ${DUR}s)"
