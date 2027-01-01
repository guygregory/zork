#!/bin/sh
set -eu
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-3}"
# Embree 4 is used for BVH construction and intersections.
g++ -std=c++17 -O3 -fopenmp ${CXXFLAGS:-} tools/bake.cpp ${EMBREE_LIBS:--lembree4} -o "$tmp/bake"
pass="${PASS:-all}"
case "$pass" in
  all|light|sky|gloss|shadows|echoes) ;;
  *) echo "PASS must be all, light, sky, gloss, shadows or echoes" >&2; exit 2 ;;
esac
if [ -z "${SCENES:-}" ]; then
  SCENES="$tmp"
  node tools/extract.mjs "$SCENES"
fi
mkdir -p public/lighting public/gloss public/skylight
samples=${SAMPLES:-1536}
# Each file contains distance data in alpha. Keep it lossless when encoding
# the colour planes. Complete both encoding and validation before replacing
# an existing map, so an interrupted bake never leaves a partial WebP.
compress(){
  convert "$tmp/room.pam" -strip -quality "$1" -define webp:alpha-quality=100 -define webp:method=5 "$tmp/room.webp"
  test "$(identify -format '%wx%h' "$tmp/room.webp")" = "$2"
  chmod 644 "$tmp/room.webp"
  mv "$tmp/room.webp" "$3"
}
count=0
for file in "$SCENES"/*.tri; do
  id=$(basename "$file" .tri)
  case ",${ROOM_IDS:-}," in *,"$id",*|,,) ;; *) continue ;; esac
  count=$((count+1))
  if [ "$pass" = all ] || [ "$pass" = light ]; then
    "$tmp/bake" "$samples" < "$file" > "$tmp/room.pam"
    compress 96 168x1488 "public/lighting/r$id.webp"
    echo "Baked room $id"
  fi
  if [ "$pass" = all ] || [ "$pass" = light ] || [ "$pass" = sky ]; then
    "$tmp/bake" --sky "$((samples/2))" < "$file" > "$tmp/room.pam"
    # Preserve small sky values behind glass and contact data in A.
    convert "$tmp/room.pam" -strip -define webp:lossless=true -define webp:method=5 "$tmp/room.webp"
    test "$(identify -format '%wx%h' "$tmp/room.webp")" = "168x1488"
    chmod 644 "$tmp/room.webp"
    mv "$tmp/room.webp" "public/skylight/s$id.webp"
    echo "Baked skylight $id"
  fi
  if [ "$pass" = all ] || [ "$pass" = gloss ]; then
    "$tmp/bake" --gloss "$((samples/24))" < "$file" > "$tmp/room.pam"
    compress 93 400x400 "public/gloss/g$id.webp"
    echo "Baked gloss $id"
  fi
done
test "$count" -gt 0 || { echo "No matching scenes in $SCENES" >&2; exit 1; }
if [ "$pass" = all ] || [ "$pass" = light ]; then
  node --input-type=module <<'JS'
import fs from 'node:fs'
const ids=fs.readdirSync('public/lighting').filter(f=>/^r\d+\.webp$/.test(f)).map(f=>Number(f.slice(1,-5))).sort((a,b)=>a-b)
fs.writeFileSync('src/probes.json',JSON.stringify(ids)+'\n')
JS
fi
# The depth fields must use the same static mesh and fixture positions.
if [ "$pass" = all ] || [ "$pass" = shadows ]; then
  node tools/fixtures.mjs "$SCENES" "$tmp/bake"
fi

if [ "$pass" = all ] || [ "$pass" = echoes ]; then
  node tools/echoes.mjs "$SCENES" "$tmp/bake"
fi
