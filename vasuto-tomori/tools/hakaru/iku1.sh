S=/tmp/claude-0/s/068880560709/scratchpad; o=$1; cd /home/user/-/vasuto-tomori && npx vite build --outDir $S/dC --emptyOutDir 2>&1 | grep -i "error\|built"; cd $S; export R=$S/dC; (timeout 50 node hakaru/yori.js aya & timeout 50 node hakaru/mae.js $o machi aya & timeout 60 node hakaru/toru.js aya & wait)
cvv/bin/python - $o <<'P'
import cv2,numpy as np,sys
o=sys.argv[1]; a=[cv2.resize(cv2.imread(f'hakaru/yo/aya_{j}.png'),(640,640),interpolation=3) for j in range(4)]; m=cv2.resize(cv2.imread(f'ev/{o}_aya.png'),(1067,1280),interpolation=3); r=np.hstack([np.vstack([np.hstack(a[:2]),np.hstack(a[2:])]),m]); b=[]
for k in range(4):
    x=cv2.imread(f'hakaru/out/aya_{k}.png',-1); al=x[...,3:]/255.; y=(x[...,:3]*al+np.array([150,130,120])*(1-al)).astype(np.uint8); ys,xs=np.where(x[...,3]>50); y=y[max(0,ys.min()-9):ys.min()+int(.62*(ys.max()-ys.min())),max(0,xs.min()-9):xs.max()+9]; b.append(cv2.resize(y,(int(y.shape[1]*760/y.shape[0]),760),interpolation=3))
b=np.hstack(b); b=cv2.resize(b,(r.shape[1],int(b.shape[0]*r.shape[1]/b.shape[1]))); cv2.imwrite(f'ev/{o}.jpg',np.vstack([r,b]))
P
