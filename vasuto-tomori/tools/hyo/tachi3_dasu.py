import cv2,numpy as np
from PIL import Image
import os; os.makedirs('art5',exist_ok=True)
K=dict(rino=1130,ena=1060,ren=1040,mori=1060,mayoi=1200)
for i,H in K.items():
    a=cv2.imread(f'ev/c4_{i}.png',-1).astype(np.float32); al=a[:H,:,3]/255; al=np.clip((al-.06)/.86,0,1)
    n,l,s,_=cv2.connectedComponentsWithStats((al>.15).astype(np.uint8),connectivity=8); k=np.argmax(s[1:,4])+1; sm=np.isin(l,[j for j in range(1,n) if j!=k and s[j,4]<400]); al[sm]=0
    c=a[:H,:,:3]; core=al>.9; _,lb=cv2.distanceTransformWithLabels((~core).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); y,x=np.nonzero(core); idx=np.zeros((lb.max()+1,3),np.float32); idx[lb[y,x]]=c[y,x]; c=np.where(core[...,None],c,idx[lb]*.7+c*.3)
    ys=np.where((al>.3).any(1))[0]; xs=np.where((al>.3).any(0))[0]; y0=max(ys[0]-10,0); x0,x1=max(xs[0]-6,0),min(xs[-1]+7,al.shape[1]); q=860/(H-y0); pm=np.dstack([c*al[...,None],al*255])[y0:H,x0:x1]; r=cv2.resize(pm,(round((x1-x0)*q),860),interpolation=cv2.INTER_AREA); A=r[...,3:]/255; o=np.dstack([r[...,:3]/np.maximum(A,1e-3)*(A>0),r[...,3]]).clip(0,255).round().astype(np.uint8)
    Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save(f'art5/{i}.webp',quality=92,method=6); print(i,o.shape,os.path.getsize(f'art5/{i}.webp'))
