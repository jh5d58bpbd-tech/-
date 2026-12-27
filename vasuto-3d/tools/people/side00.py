# 横の絵で、腕に隠れていた上着とレギンスを、正面の絵の色（行ごとの中央値）で塗り直す
import cv2,numpy as np
from scipy.ndimage import gaussian_filter1d as gs
S='/tmp/claude-0/s/068880560709/scratchpad/hull/'; Y=np.arange(1000)
f=cv2.imread(S+'00c_0.png',-1).astype(np.float32); m=cv2.imread(S+'00c_1_before.png',-1).astype(np.float32)
def crop(m): ys=np.where((m[...,3]>120).sum(1)>2)[0]; return ys.min(),ys.max()+1
print(f.shape,m.shape,crop(f),crop(m))
l=np.interp(Y,[150,200,300,400,470,500,501,590],[230,206,202,206,222,232,262,276]); r=np.interp(Y,[150,200,300,400,470,500,590],[280,309,316,322,334,341,341])
C=np.zeros((1000,3),np.float32)
for y in range(140,600): C[y]=np.median(f[y,(200 if y<488 else 205):(232 if y<488 else 235),:3],0)
C[:175]=C[175]; C[:488]=C[:488]*.35+np.float32([102,82,36])*.65; J,L=C.copy(),C.copy(); J[486:]=C[470:486].mean(0); L[:500]=C[502:520].mean(0); J=gs(J,22,axis=0); L=gs(L,10,axis=0)
rng=np.random.default_rng(3); nz=cv2.GaussianBlur(rng.normal(0,1,m.shape[:2]).astype(np.float32),(0,0),9); nz=nz/nz.std()*.04; fine=cv2.GaussianBlur(rng.normal(0,1,m.shape[:2]).astype(np.float32),(0,0),1.1); nz+=fine/fine.std()*.02
o=m.copy(); hem=491
for y in range(152,585):
    a,b=int(l[y]),int(r[y]); x=np.arange(a,b); t=(x-a)/(b-a); c=(J if y<hem else L)[y][None]*(1+nz[y,a:b])[:,None]*(.8+.34*np.sin(np.pi*np.clip(t*.9+.12,0,1)))[:,None]
    if y<hem:
        s=.40+.10*np.sin(y/150.); c*=(1-.42*np.exp(-((t-s)*(b-a)/2.2)**2))[:,None]; c+=22*np.exp(-((t-s)*(b-a)-3.5)**2/3)[:,None]
        if y>hem-22: c*=1-.35*np.exp(-((y-hem+19)/1.6)**2)
        if y>hem-7: c=c*.55
    e=np.minimum(1,np.minimum(x-a,b-1-x)/9.)[:,None]; e=e*e*(3-2*e); o[y,a:b,:3]=m[y,a:b,:3]*(1-e)+c*e if y>585 else np.where(np.ones_like(c)>0,c*e+m[y,a:b,:3]*(1-e),c)
cv2.imwrite(S+'00c_1.png',o.clip(0,255).astype(np.uint8))
