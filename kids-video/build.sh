#!/bin/bash
# 書き出す。 使い方: build.sh 作業フォルダ [話数...]（作業フォルダは w/sing, w/node, v, a を含む。話数を省くと3本）
set -e
Z=$1; shift; EPS=${*:-1 2 3}; D=$(cd "$(dirname "$0")"; pwd); O=$D/out; mkdir -p $O $Z/r; cp $D/src/render.mjs $Z/w/node/
F=$Z/w/node/node_modules/@expo-google-fonts/mochiy-pop-one/400Regular/MochiyPopOne_400Regular.ttf
cd $Z/w/node; rm -f $Z/r/*
for e in $EPS; do N=$(python3 -c "import json,math;print(math.ceil(json.load(open('$Z/a/ep$e.json'))['end']*24))"); for s in $(seq 0 480 $((N-1))); do b=$((s+480)); [ $b -gt $N ] && b=$N; echo $e $s $b; done; done |
 xargs -P 4 -L 1 bash -c 'node render.mjs $0 '$D'/assets '$Z'/a/ep$0.json '$F' video '$Z'/r/$0_$(printf %05d $1).mp4 $1 $2 || exit 255'
N=(x tearai iro oyasumi); for i in $EPS; do n=${N[$i]}; ls $Z/r/${i}_*.mp4 | sed "s/.*/file '&'/" > $Z/r/l$i.txt
 ffmpeg -y -v error -f concat -safe 0 -i $Z/r/l$i.txt -i $Z/a/ep$i.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart $O/0$i-$n.mp4; done
ls -la $O
