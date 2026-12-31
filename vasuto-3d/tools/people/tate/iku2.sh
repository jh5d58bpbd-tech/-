# 何人かを同時に作って入れて撮る: iku2.sh 出力名 番号:id …
S=/tmp/claude-0/s/068880560709/scratchpad; o=$1; shift; cd $S/t4; for q in "$@"; do ../cvv/bin/python tate.py ${q%%:*} /home/user/-/vasuto-3d/src/people 2>&1 | grep -v "^展開\|^点" & done; wait
cd /home/user/-/vasuto-tomori && npx vite build --outDir $S/dC --emptyOutDir 2>&1 | grep -i "error\|built"; cd $S; export R=$S/dC; I=""; for q in "$@"; do I="$I ${q##*:}"; done; (timeout 50 node hakaru/yori.js $I & timeout 50 node hakaru/mae.js $o machi $I; wait)
for q in "$@"; do i=${q##*:}; cvv/bin/python -c "
import cv2,numpy as np
a=[cv2.resize(cv2.imread(f'hakaru/yo/${i}_{j}.png'),(640,640),interpolation=cv2.INTER_AREA) for j in range(4)]; m=cv2.resize(cv2.imread('ev/${o}_$i.png'),(1067,1280),interpolation=cv2.INTER_AREA)
cv2.imwrite('ev/${o}_$i.jpg',np.hstack([np.vstack([np.hstack(a[:2]),np.hstack(a[2:])]),m]))"; done
timeout 40 node hakaru/narabe.js $I; for q in "$@"; do cvv/bin/python hakaru/narabe.py ${q%%:*} ${q##*:} ev/${o}_${q##*:}z.jpg; done; echo できた
