# 一人分を通しで：形→軽量化→色→見くらべ→書き出し
cd /tmp/claude-0/s/068880560709/scratchpad; cvv/bin/python n9/kata.py $1 vol 2>&1 | grep "rror\|line" ; cvv/bin/python n9/yaku.py $1 | grep "面\|rror"; bash c1.sh $1 $2 $3 2>&1 | grep -v WARN; cvv/bin/python -c "
import cv2,numpy as np
a=cv2.imread('ev/L_$1.jpg');b=cv2.imread('ev/Q.jpg');a=cv2.resize(a,(2600,1040));b=cv2.resize(b,(2600,int(b.shape[0]*2600/b.shape[1])));cv2.imwrite('ev/F.jpg',np.vstack([a,b]))"
