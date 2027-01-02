import cv2,numpy as np,sys
n,id,f=sys.argv[1:4]; S='/home/user/-/vasuto-tomori/docs/situ5/'; r=cv2.imread(S+f+'-fixed.jpg'); bx=[tuple(map(int,b.split(','))) for b in sys.argv[4:]]
t=[cv2.resize(r[y0:y1,x0:x1],(700,800),interpolation=cv2.INTER_CUBIC) for x0,x1,y0,y1 in bx]; g=[cv2.resize(cv2.imread(f'ev/{n}_{id}{i}.png'),(700,800),interpolation=cv2.INTER_AREA) for i in range(6)]
cv2.imwrite(f'ev/{n}_{id}.jpg',np.vstack([np.hstack(t),np.hstack([g[0],g[5],g[1]]),np.hstack([g[2],g[3],g[4]])]))
