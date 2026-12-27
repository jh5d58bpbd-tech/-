# 四方向の拡大 2x2 : 番号 y0 y1 X0
cd /tmp/claude-0/s/068880560709/scratchpad; cvv/bin/python n9/full.py $1 0123 $2 $3 $4; cvv/bin/python -c "
import cv2,numpy as np
a=cv2.imread('ev/P.jpg'); w=a.shape[1]//4; b=np.vstack([np.hstack([a[:,:w],a[:,w:2*w]]),np.hstack([a[:,2*w:3*w],a[:,3*w:4*w]])]); cv2.imwrite('ev/F.jpg',b); print(b.shape)"
