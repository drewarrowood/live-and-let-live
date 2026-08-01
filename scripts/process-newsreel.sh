#!/bin/sh
# Compress AI raw clip → silent H.264 baseline newsreel for web
set -eu
IN="$1"
OUT="$2"
TMP="${OUT%.*}.tmp.mp4"
# Match existing pipeline: strip audio, baseline profile, web-safe, compact
ffmpeg -y -i "$IN" -an \
  -vf "format=gray,eq=contrast=1.08:brightness=-0.02:gamma=0.95,noise=alls=6:allf=t,scale=448:672:flags=lanczos,setsar=1" \
  -c:v libx264 -profile:v baseline -level 3.0 -pix_fmt yuv420p \
  -crf 28 -preset medium -threads 4 \
  -movflags +faststart \
  "$TMP"
mv "$TMP" "$OUT"
echo "OK $OUT ($(wc -c < "$OUT") bytes)"
