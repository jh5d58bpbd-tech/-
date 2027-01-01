# マヨイを作り直して撮る
S=/tmp/claude-0/s/068880560709/scratchpad; cd $S/t4; ../cvv/bin/python tate.py 9 /home/user/-/vasuto-3d/src/people 2>&1 | grep -i "error\|Trace\|KB"
cd /home/user/-/vasuto-tomori && npx vite build --outDir $S/dC --emptyOutDir 2>&1 | grep -i "error\|built"; cd $S; export R=$S/dC; (timeout 55 node hakaru/mawari_m.js mayoi & bash shiho.sh Gm mayoi $R & wait)
cvv/bin/python -c "
import cv2,numpy as np
a=cv2.imread('ev/Gm.png'); cv2.imwrite('ev/x8.jpg',np.vstack([cv2.resize(a,(1800,int(a.shape[0]*1800/a.shape[1]))),cv2.resize(cv2.imread('hakaru/yo/r_mayoi.png'),(1800,900))]))"
