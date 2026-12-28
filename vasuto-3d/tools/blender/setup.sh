#!/bin/bash
# Blender 本体（公式の Python 版 bpy、GPL、無料、登録なし）を入れる。約1GB。二度目は何もしない
# 使い方: bash tools/blender/setup.sh [入れる場所]
set -e
D=${1:-${BLENDER_ENV:-$HOME/.cache/vasuto-blender}}
[ -x "$D/bin/python" ] || python3.13 -m venv "$D"
"$D/bin/python" -c 'import bpy' 2>/dev/null || "$D/bin/pip" install -q --disable-pip-version-check bpy==5.3.1
"$D/bin/python" -c 'import bpy; print("Blender", bpy.app.version_string)'
echo "$D/bin/python"
