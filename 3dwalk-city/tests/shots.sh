#!/bin/bash
# 使い方: bash tests/shots.sh 名前 名前 …  テストが撮った画像を1枚に並べて tests/out/s.png にする
cd "$(dirname "$0")"; PYTHONPATH=$PWD/.cache/py python3 - "$@" <<'P'
import sys
from PIL import Image
I=[Image.open(n+'.png').convert('RGB') for n in sys.argv[1:]];h=min(800,max(i.height for i in I));I=[i.resize((round(i.width*h/i.height),h)) for i in I]
R=[];x=0;row=[]
for i in I:
    if x+i.width>1600 and row: R.append(row);row=[];x=0
    row.append(i);x+=i.width
R.append(row);W=Image.new('RGB',(max(sum(i.width for i in r) for r in R),h*len(R)))
for j,r in enumerate(R):
    x=0
    for i in r: W.paste(i,(x,j*h));x+=i.width
W.save('out/s.png'); print('tests/out/s.png',W.size)
P
