cd /home/user/-/vasuto-3d && npx vite build --mode kao 2>&1 | grep -i error; cd /tmp/claude-0/s/068880560709/scratchpad; (timeout 100 node hx.js $1 & timeout 100 node act3.js $1 0 5 & timeout 100 node act3.js $1 5 10 & wait) 2>&1 | grep -v "GL Dr"
cvv/bin/python -c "
import cv2,numpy as np
cv2.imwrite('ev/H.jpg',np.hstack([cv2.imread('ev/x_$1%d.png'%i) for i in range(6)])[:,:])
a=[cv2.resize(cv2.imread('ev/a_$1%d.png'%i)[0:700],None,fx=1.2,fy=1.2) for i in range(10)]; cv2.imwrite('ev/A.jpg',np.vstack([np.hstack(a[:5]),np.hstack(a[5:])]))"
