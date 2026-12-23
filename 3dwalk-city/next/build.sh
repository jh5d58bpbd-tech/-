#!/bin/sh
# イベント入りの試作版を作る: sh next/build.sh 出力フォルダ
set -e; cd "$(dirname "$0")"; mkdir -p "$1"; cp ../viewer/* events.js events.json "$1"/
sed -i 's#<script src="shops.js"></script>#&\n<script src="events.js"></script>#; s#<title>[^<]*#<title>流川ウォーク イベント試作版#' "$1/index.html"
