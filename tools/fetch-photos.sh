#!/usr/bin/env bash
# Re-downloads every photo listed in tools/photos.tsv from Unsplash's image CDN
# (free Unsplash License photos only) into assets/photos/, cropped to 3:2:
#   <key>-480/960/1600.avif  and  <key>-480/960.webp
# Columns: key, unsplash id, photographer, username, image base, alt text.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p assets/photos
while IFS=$'\t' read -r key id name user base alt; do
  for w in 480 960 1600; do
    h=$((w * 2 / 3))
    curl -sf -o "assets/photos/$key-$w.avif" "https://images.unsplash.com/$base?w=$w&h=$h&fit=crop&crop=entropy&fm=avif&q=50"
    if [ "$w" != 1600 ]; then
      curl -sf -o "assets/photos/$key-$w.webp" "https://images.unsplash.com/$base?w=$w&h=$h&fit=crop&crop=entropy&fm=webp&q=62"
    fi
  done
  echo "ok $key"
done < tools/photos.tsv
