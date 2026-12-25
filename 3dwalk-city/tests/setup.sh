#!/bin/bash
# 確認に要る部品を .cache に用意する（あれば何もしない）。費用のかかるものは使わない
cd "$(dirname "$0")" && mkdir -p .cache out && cd .cache
[ -f package/build/three.min.js ] || { curl -sSfL https://registry.npmjs.org/three/-/three-0.149.0.tgz | tar xz package/build/three.min.js; } || exit 1
[ -f map.xml ] || curl -sSf -o map.xml 'https://api.openstreetmap.org/api/0.6/map?bbox=132.46,34.3885,132.464,34.3925' || echo '街の実データを取れなかった（names.py だけ使えない）'
[ -d py/PIL ] || pip install -q --target py pillow 2>&1 | grep -i error; true
