# 脚を左右そろえて立たせる（絵を行ごとに横へずらすだけ）。横の絵は、腕の下の上着をならす
import cv2,numpy as np
from scipy.ndimage import gaussian_filter1d as gs
S='/tmp/claude-0/s/068880560709/scratchpad/hull/'
for v in(0,2):
    m=cv2.imread(S+f'00c_{v}.png',-1).astype(np.float32); W=m.shape[1]; a=m[...,3]>120; cl=[];ys=[]
    for y in range(590,990):
        r=np.where(a[y])[0]; g=[q for q in np.split(r,np.where(np.diff(r)>3)[0]+1) if len(q)>24]
        if len(g)==2: ys.append(y); cl.append((g[0][0],g[0][-1],g[1][0],g[1][-1]))
    cl=np.array(cl,float); Y=np.arange(1000); I=[gs(np.interp(Y,ys,cl[:,i]),9) for i in range(4)]; c0,c1=(I[0]+I[1])/2,(I[2]+I[3])/2; gap=(I[1]+I[2])/2
    mid=252 if v==0 else (c0[590]+c1[590])/2; ramp=np.clip((Y-505)/110,0,1); ramp=ramp*ramp*(3-2*ramp); tg=np.interp(Y,[590,700,850,1000],[50,54,58,62]); s0=(mid-tg-c0)*ramp; s1=(mid+tg-c1)*ramp; print(v,W,mid,len(ys),s0[[600,750,900]],s1[[600,750,900]])
    X=np.arange(W,dtype=np.float32)[None,:].repeat(1000,0); Yy=Y[:,None].astype(np.float32).repeat(W,1); L=X<mid; low=Yy>505; g0=(gap+ (mid-252 if v==0 else 0))[:,None]
    mx=np.where(low,np.where(L,X-s0[:,None],X-s1[:,None]),X); mm=m.copy(); mm[...,:3]*=mm[...,3:]/255; o=cv2.remap(mm,mx.astype(np.float32),Yy,cv2.INTER_CUBIC,borderValue=0); cross=(Yy>590)&np.where(L,mx>gap[:,None],mx<gap[:,None]); o[cross]=0; al=np.clip(o[...,3:],1,255)/255; o[...,:3]/=al; cv2.imwrite(S+f'00c_{v}.png',o.clip(0,255).astype(np.uint8))
m=cv2.imread(S+'00c_1.png',-1).astype(np.float32); Y=np.arange(1000); l=np.interp(Y,[160,200,300,400,470,520,580],[232,212,205,212,232,262,286]); r=np.interp(Y,[160,200,300,400,470,520,580],[272,305,312,318,330,336,336]); cL=np.stack([m[y,max(0,int(l[y])-12):int(l[y])-2,:3].mean(0) for y in Y]); cR=np.stack([m[y,int(r[y])+3:int(r[y])+13,:3].mean(0) for y in Y]); cR[370:500]=np.stack([np.median(m[y,346:356,:3],0) for y in range(370,500)]); cL[370:425]=np.median(m[430:480,196:212,:3],(0,1)); cR[503:]=np.stack([m[y,248:256,:3].mean(0) for y in range(503,1000)]); cL[503:]=cR[503:]; cL,cR=np.vstack([gs(cL[:503],6,axis=0),gs(cL[503:],4,axis=0)]),np.vstack([gs(cR[:503],6,axis=0),gs(cR[503:],4,axis=0)])
rng=np.random.default_rng(3); nz=cv2.GaussianBlur(rng.normal(0,1,m.shape[:2]).astype(np.float32),(0,0),7); nz=nz/nz.std()*.07
o=m.copy()
for y in range(160,580):
    a,b=int(l[y]),int(r[y]); t=np.linspace(0,1,b-a)[:,None]; o[y,a:b,:3]=(cL[y]*(1-t)+cR[y]*t)*(1+nz[y,a:b,None])*(1-.12*np.sin(t*3.14))
cv2.imwrite(S+'00c_1.png',o.clip(0,255).astype(np.uint8))
R=[]
for v in range(4): m=cv2.imread(S+f'00c_{v}.png',-1); a=m[...,3:]/255.; R.append((m[...,:3]*a+np.array([90,200,90])*(1-a)).astype(np.uint8))
cv2.imwrite(S+'../y1.jpg',np.hstack(R))
