#!/bin/sh
set -eu
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
g++ -std=c++17 -O3 -fopenmp tools/bake.cpp -o "$tmp/bake"
for mode in 0 1 2; do
 OMP_NUM_THREADS=3 "$tmp/bake" "$mode" > "$tmp/faces.ppm"
 convert "$tmp/faces.ppm" -strip -define png:exclude-chunks=date,time "public/lighting/$mode.png"
done
