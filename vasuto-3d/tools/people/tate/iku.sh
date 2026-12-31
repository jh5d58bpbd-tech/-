# 一人を作って入れて撮る: iku.sh 番号 id 出力名
S=/tmp/claude-0/s/068880560709/scratchpad; cd $S/t4; ../cvv/bin/python tate.py $1 /home/user/-/vasuto-3d/src/people 2>&1 | grep -v "^展開\|^点" || exit 1
cd /home/user/-/vasuto-tomori && npx vite build --outDir $S/dC --emptyOutDir 2>&1 | grep -i "error\|built"; cd $S; export R=$S/dC; (timeout 50 node hakaru/yori.js $2 & timeout 50 node hakaru/mae.js $3 machi $2; wait)
cvv/bin/python -c "
import cv2,numpy as np
a=[cv2.resize(cv2.imread(f'hakaru/yo/$2_{i}.png'),(640,640),interpolation=cv2.INTER_AREA) for i in range(4)]; m=cv2.resize(cv2.imread('ev/$3_$2.png'),(1067,1280),interpolation=cv2.INTER_AREA)
cv2.imwrite('ev/$3.jpg',np.hstack([np.vstack([np.hstack(a[:2]),np.hstack(a[2:])]),m]))"
timeout 40 node hakaru/narabe.js $2; cvv/bin/python hakaru/narabe.py $1 $2 ev/$3z.jpg; echo できた
