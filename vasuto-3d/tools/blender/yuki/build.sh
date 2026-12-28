#!/bin/bash
# ユキ（Blender で撮る用）を組み立てて描く。
# 使い方: bash tools/blender/yuki/build.sh 向き [大きさ] [きめ細かさ] [置き場所]
#   向き: f正面 q斜め s左横 l右横 F全身 B背中（続けて書ける 例 fq）
set -e
Y=$(cd "$(dirname "$0")" && pwd); V=${1:-f}; SZ=${2:-640x800}; SPP=${3:-16}
export YUKI_WORK=${4:-$HOME/.cache/vasuto-yuki} YUKI_KATA=$Y/../../people/kata/yh.py
PY=${YUKI_PY:-python3}; BL=${BLENDER_ENV:-$HOME/.cache/vasuto-blender}/bin/python   # PY には numpy scipy opencv と scikit-image が要る
mkdir -p "$YUKI_WORK"/{h5,n9,ev,f1,g3}; cp "$Y"/*.py "$YUKI_WORK/h5/"; cp "$Y"/fuku/*.py "$YUKI_WORK/f1/"; cp "$Y"/game/*.py "$YUKI_WORK/g3/"; cp "$Y"/data/{yuki_head.npz,skin.png,fit.npz,lm_front.npy,lm_close.npy} "$YUKI_WORK/h5/"; cp "$Y"/data/{low_00.npz,kami_hone.npz,tpl_female_asian.npz} "$YUKI_WORK/n9/"
for n in col_00 R00_0 R00_1 R00_2 R00_3 H00_0; do "$PY" -c "import cv2,sys; cv2.imwrite(sys.argv[2],cv2.imread(sys.argv[1]))" "$Y/data/$n.webp" "$YUKI_WORK/n9/$n.png"; done
gcc -O3 -shared -fPIC -o "$YUKI_WORK/n9/ras.so" "$Y/ras.c" -lm
(cd "$YUKI_WORK/f1"; "$PY" nuri.py; "$PY" katachi.py st=2.4; "$PY" utsusu.py)   # 上着の柄と形、設定画の塗りを写す
cd "$YUKI_WORK/h5"
# 顔の形や肌を変えた時は YUKI_HEAD=1 を付ける（頭と肌から作り直す）
[ -z "$YUKI_HEAD" ] || { "$PY" head2.py; "$PY" paint.py; }
"$PY" kami.py n=${YUKI_HAIR:-22000}
[ "$V" != - ] || V=; for ((i=0;i<${#V};i++)); do "$BL" scene.py --more spp=$SPP size=$SZ v=${V:$i:1}; done   # 髪が重いので一枚ずつ
ls "$YUKI_WORK"/ev/v_*.png 2>/dev/null || true
# ゲームの体も作り直す時は YUKI_GAME=1（xatlas と fast-simplification が要る）。向きに - を渡すと撮影だけ省く
if [ -n "$YUKI_GAME" ]; then
  "$BL" "$YUKI_WORK/f1/himo.py"; cd "$YUKI_WORK/g3"; "$BL" kao_e.py; "$PY" nagare.py; "$PY" kumi.py; "$PY" me.py; "$PY" kami_e.py; "$PY" yaki.py; cp yuki.bin yuki.webp yuki_kami.webp "$Y/../../../src/people/"
fi
