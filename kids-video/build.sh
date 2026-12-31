#!/bin/bash
# 書き出す。 使い方: build.sh 作業フォルダ [話数...]（作業フォルダは w/sing, w/node, v, a を含む。話数を省くと3本）
set -e
Z=$1; shift; EPS=${*:-1 2 3}; D=$(cd "$(dirname "$0")"; pwd); O=$D/out; mkdir -p $O; W=$(mktemp -d $Z/r.XXXXXX);  # 毎回専用の場所を使い、同時に走らせても混ざらない
 cp $D/src/render.mjs $D/src/tale.mjs $D/src/stories.mjs $Z/w/node/
F=$Z/w/node/node_modules/@expo-google-fonts/mochiy-pop-one/400Regular/MochiyPopOne_400Regular.ttf
cd $Z/w/node; 
for e in $EPS; do N=$(python3 -c "import json,math;print(math.ceil(json.load(open('$Z/a/ep$e.json'))['end']*24))"); for s in $(seq 0 480 $((N-1))); do b=$((s+480)); [ $b -gt $N ] && b=$N; echo $e $s $b; done; done |
 xargs -P 4 -L 1 bash -c 'node render.mjs $0 '$D'/assets '$Z'/a/ep$0.json '$F' video '$W'/$0_$(printf %05d $1).mp4 $1 $2 || exit 255'
N=(x tearai iro oyasumi otetsudai otsukisama niji kage shizuku ouchi oto); for i in $EPS; do n=${N[$i]}; q=$(printf %02d $i); ls $W/${i}_*.mp4 | sed "s/.*/file '&'/" > $W/l$i.txt
 ffmpeg -y -v error -xerror -f concat -safe 0 -i $W/l$i.txt -i $Z/a/ep$i.wav -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart $O/$q-$n.mp4
 python3 - $O/$q-$n.mp4 $Z/a/ep$i.json <<'P'
import json,subprocess,sys
d=float(subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=duration','-of','csv=p=0',sys.argv[1]]));e=json.load(open(sys.argv[2]))['end']
assert abs(d-e)<.2,f'長さが違う {d} {e}'
print('長さOK',d)
P
done
ls -la $O
