#!/bin/sh
set -e
cd "$(dirname "$0")/../public/images/coffees"
mkdir -p 240 560
for f in *.webp; do
  width=$(sips -g pixelWidth "$f" | awk '/pixelWidth/ { print $2 }')
  for size in 240 560; do
    [ "$size/$f" -nt "$f" ] && continue
    cwebp -quiet -q 80 -resize "$((width < size ? width : size))" 0 "$f" -o "$size/$f"
  done
done
