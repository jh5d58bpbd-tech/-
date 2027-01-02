#!/bin/bash
# 全部のテストを並べて回す（同時に J 本）。使い方：runall.sh 作業フォルダ [URL] ["t40 t41"]
# 月や年の変わり目でも落ちないように、DAY=2026-12-29 を付けると日付を固定して回す（fixdate.js。prep.sh に渡した日と同じ日にする）
SP=$1; U=$2; T=${3:-"t43 t42 t40 t41 t39 t38 t27 t34 t30 t25 t28 t35 t24 t23 t22 t31 t19 t17 t10f t26 t32 t33 t36 t29off t37compat"}
export SP U R="$(cd "$(dirname "$0")" && pwd)"; [ -n "$DAY" ] && export FAKE_DATE=$DAY NODE_OPTIONS="--require $R/fixdate.js"; mkdir -p "$SP/out"; rm -f "$SP"/out/t*.txt
one(){ f=$SP/out/$1.txt; s=$(date +%s); timeout 280 node $R/$1.js $SP $U > $f 2>&1; rc=$?; st=""; { [ $rc -ne 0 ] || grep -q "Node.js v\|途中で止ま" $f; } && st="  ** 途中で止まった (rc=$rc) **"; echo "$1 $(grep '^OK' $f | grep -vcE '^OK [0-9]+ ') OK / $(grep -c '^NG' $f) NG $(( $(date +%s)-s ))s$st"; }; export -f one
printf '%s\n' $T | xargs -P ${J:-4} -I{} bash -c "one {}"
cat "$SP"/out/t*.txt | grep '^OK' | grep -vcE '^OK [0-9]+ ' | sed 's/^/合計 OK /'; grep -H '^NG' "$SP"/out/t*.txt | cut -c1-400; echo done
