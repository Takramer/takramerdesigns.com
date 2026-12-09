#!/usr/bin/env bash
# Uber widgets study media. Copies and encodes the concept's renders into the site; safe to rerun,
# and only redoes a file when its source is newer. Stills: jpg (q 3), 2560 wide, like the Robinhood
# stills. Films: 1080p60 h264, no audio, crf 24, which lands near the rh-*.mp4 clips (0.5 to 1 Mbit/s).
#   scripts/uber-media.sh [source-dir]
set -euo pipefail
src="${1:-/Users/thomaskramer/Downloads/aiProjects/uber/video/out}"
root="$(cd "$(dirname "$0")/.." && pwd)"
img="$root/src/assets/studies/uber"
clips="$root/public/clips"
mkdir -p "$img/stills" "$img/films" "$clips"
stale() { [ ! -f "$2" ] || [ "$1" -nt "$2" ]; }  # source newer than output, or output missing

for n in overview commute usual restock trips more modes presets flow; do
  f="$src/stills/$n.png"; o="$img/stills/$n.jpg"
  [ -f "$f" ] || { echo "missing $f" >&2; continue; }
  stale "$f" "$o" && { ffmpeg -v error -y -i "$f" -vf "scale='min(2560,iw)':-2" -q:v 3 -pix_fmt yuvj420p "$o"; echo "still $n"; }
done
for n in wall spend week plans modes; do
  f="$src/films/$n.mp4"; p="$src/films/$n.jpg"
  if [ -f "$p" ]; then
    stale "$p" "$img/films/$n.jpg" && { ffmpeg -v error -y -i "$p" -vf "scale='min(1920,iw)':-2" -q:v 3 -pix_fmt yuvj420p "$img/films/$n.jpg"; echo "poster $n"; }
  elif [ ! -f "$img/films/$n.jpg" ]; then  # no render yet: a still stands in until the poster exists
    case $n in plans) s=restock;; modes) s=modes;; *) s=overview;; esac
    cp "$img/stills/$s.jpg" "$img/films/$n.jpg"; echo "placeholder poster $n (no render yet)" >&2
  fi
  if [ -f "$f" ]; then
    stale "$f" "$clips/uber-$n.mp4" && { v=(-crf 24); [ $n = wall ] && v=(-crf 27)  # the square wall at its own 1200 px, like its poster: about 4 MB, near farhold-tour
    ffmpeg -v error -y -i "$f" -an -c:v libx264 -preset slow "${v[@]}" -pix_fmt yuv420p -movflags +faststart "$clips/uber-$n.mp4"; echo "film $n"; }
  else echo "missing $f" >&2; fi
done
