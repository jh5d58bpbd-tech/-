# レンの正面の、腰から下を剣のない絵へ。元の絵は剣だけに使う
import cv2,numpy as np,os,shutil
T='../t4/'
for a,b in((T+'c6_f.png',T+'c6_f_ken.png'),('I6_f.png','I6_f_ken.png')):
    if not os.path.exists(b): shutil.copy(a,b)
c=cv2.imread(T+'c6_f_ken.png',-1); I=cv2.imread('I6_f_ken.png'); r=cv2.imread(T+'ban6_f.png',-1); al=r[...,3]; hi=cv2.resize(I[160:4960],(2000,2400),interpolation=cv2.INTER_AREA); cv2.imwrite(T+'ban6_ken.png',hi)
m=(al>200)&(cv2.resize(c[...,3],(2000,2400))>200); m[:1000]=False; m[:,:760]=False; k=r[...,:3].astype(np.float32)
for i in range(3): p,q=k[...,i][m],hi[...,i][m].astype(np.float32); s=np.clip(q.std()/p.std(),.8,1.2); k[...,i]=(k[...,i]-p.mean())*s+q.mean()
k=k.clip(0,255); k[al<90]=(240,243,247); t=np.clip((np.arange(2400)/2-470)/20,0,1)[:,None,None]; h=(hi*(1-t)+k*t).astype(np.uint8)
lo=cv2.resize(h,(1000,1200),interpolation=cv2.INTER_AREA); la=cv2.resize(al,(1000,1200),interpolation=cv2.INTER_AREA); y=np.arange(1200)[:,None]; A=np.where(y<480,c[...,3],la); C_=np.where(y[...,None]<480,c[...,:3],lo); cv2.imwrite(T+'c6_f.png',np.dstack([C_,A]).astype(np.uint8))
o=I.copy(); o[160:4960]=np.where((np.arange(4800)[:,None,None]<470*4),I[160:4960],cv2.resize(h,(4000,4800),interpolation=cv2.INTER_CUBIC)); cv2.imwrite('I6_f.png',o)
