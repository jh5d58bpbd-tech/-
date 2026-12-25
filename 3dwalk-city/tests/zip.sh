#!/bin/bash
# 使い方: bash tests/zip.sh 札の箱  →  tests/out/nagarekawa-walk_日付_札の箱.zip（保存済みの中身だけ。相談メモとテストは入れない）
cd "$(dirname "$0")/.."; [ -z "$(git status --porcelain .)" ] || { echo '保存していない変更がある'; exit 1; }
mkdir -p tests/out; Z="$PWD/tests/out/nagarekawa-walk_$(TZ=Asia/Tokyo date +%F)_${1:-完成版}.zip"; rm -f "$Z"
git archive --format=zip --prefix=nagarekawa-walk/ -o "$Z" HEAD . && zip -qd "$Z" 'nagarekawa-walk/muse/*' 'nagarekawa-walk/tests/*'
D=$(mktemp -d); unzip -q "$Z" -d "$D"; r=0; diff -rq viewer "$D/nagarekawa-walk/viewer" || r=1
grep -rIlE 'privaterelay|claude\.ai/code|株式会社|五栄|COMPANY|BEGIN [A-Z ]*PRIVATE KEY' "$D" && r=1; rm -rf "$D"
[ $r = 0 ] && echo "検査 合格 $Z" || echo '検査 不合格。上のファイルを見る'; exit $r
