# z4.sh 番号 x0,x1,x2,x3 y 大きさ : 四方向の拡大を横にならべる
cd /tmp/claude-0/s/068880560709/scratchpad; IFS=, read -a X <<< "$2"; for v in 0 1 2 3; do cvv/bin/python n9/view0.py $1:${X[$v]}:$3:$4 $v; cp ev/P.jpg ev/z$v.jpg; done
cvv/bin/python -c "
import cv2,numpy as np
S='ev/'; a=[cv2.imread(S+f'z{v}.jpg') for v in range(4)]; cv2.imwrite(S+'P.jpg',np.vstack([np.hstack(a[:2]),np.hstack(a[2:])]))"
