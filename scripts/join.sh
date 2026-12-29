#!/usr/bin/env bash
set -euo pipefail
mkdir -p out
: > out/list.txt
for i in 0 1 2 3 4 5; do
  test -s "parts/part$i.mp4"
  echo "file '$PWD/parts/part$i.mp4'" >> out/list.txt
done
ffmpeg -y -f concat -safe 0 -i out/list.txt -i public/audio/vo.mp3 -i public/audio/sfx_bed.wav \
  -filter_complex "[2:a]volume=0.8[s];[1:a][s]amix=inputs=2:duration=longest:normalize=0,apad[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest \
  -movflags +faststart out/sue-vs-doom-gchar-final.mp4
