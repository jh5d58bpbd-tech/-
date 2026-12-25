#!/bin/bash
# 使い方: bash tests/run.sh [-v] "rl.js phone solo" "xt.js" …  3つずつ順に動かす。結果は末尾6行だけ（-v で全部）。全文は tests/out/<名前>.log
# 同時に2つ動かさない（同じ番号の口を使うため）
cd "$(dirname "$0")"; bash setup.sh || exit 1
N=6; [ "$1" = -v ] && { N=9999; shift; }
export NODE_PATH=$(npm root -g) NODE_OPTIONS="--require $PWD/pre.js"; P=; bad=0
for q in 8124 8126 8127; do python3 -m http.server $q -d ../viewer >/dev/null 2>&1 & P="$P $!"; done; trap 'kill $P 2>/dev/null' EXIT; sleep .5
one() { local l="out/${1//[ \/]/_}.log"; timeout 100 node $1 2>&1 | grep -avE 'status of 404|No active pointer with the given id' > "$l"; echo "終わり ${PIPESTATUS[0]}" >> "$l"; }
while [ $# -gt 0 ]; do b=("${@:1:3}"); J=; for c in "${b[@]}"; do one "$c" & J="$J $!"; done; wait $J
  for c in "${b[@]}"; do l="out/${c//[ \/]/_}.log"; echo "== $c"; tail -n $((N+1)) "$l" | cut -c1-300; grep -aqE '^(FAIL|ERR|PAGEERROR)|^終わり [^0]' "$l" && { echo "★要確認"; bad=1; }; done; shift ${#b[@]}; done; exit $bad
