# 後ろ髪の束：水彩の絵の左ななめ後ろから、流れに沿ってまっすぐに伸ばす → vasuto-tomori/src/ji/mayoi_taba.webp（束4本、根もとが上）
import cv2,numpy as np
from scipy.ndimage import gaussian_filter1d
from PIL import Image
A=cv2.imread('o9vk.png'); K=1.6; H,W=1024,256
S=[([(190,110),(255,270),(325,440),(385,600),(425,750),(425,880),(395,990)],(44,50,52,52,50,44,36)),
   ([(225,110),(295,270),(365,420),(430,560),(475,690),(485,810),(455,930)],(40,46,50,52,48,42,34)),
   ([(168,150),(232,310),(306,480),(362,630),(402,770),(400,900),(366,1020)],(34,38,42,44,46,44,36)),
   ([(250,150),(318,300),(388,430),(452,550),(500,660),(508,770),(484,870)],(34,38,42,44,42,38,32))]
O=[]
for n,(P,wd) in enumerate(S):
    P=np.array(P,float)*K; t=np.linspace(0,len(P)-1,H); c=np.stack([gaussian_filter1d(np.interp(t,np.arange(len(P)),P[:,i]),60,mode='nearest') for i in(0,1)],1); w=np.interp(t,np.arange(len(P)),wd)*K; d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); nx,ny=-d[:,1],d[:,0]; u=np.linspace(1,-1,W)
    q=cv2.remap(A,(c[:,:1]+nx[:,None]*w[:,None]*u).astype(np.float32),(c[:,1:]+ny[:,None]*w[:,None]*u).astype(np.float32),cv2.INTER_CUBIC).astype(np.float32); b,g,r=q[...,0],q[...,1],q[...,2]; mx=q.max(2); v=np.linspace(0,1,H)[:,None]; U=np.linspace(-1,1,W)[None]
    ok=(b>r+3)&(b-r<82)&(mx>72)&~((mx<175)&(b-r>62))&~((q.min(2)>240)); ok=cv2.morphologyEx(ok.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    w_=ok.astype(np.float32); o=None
    for sg in(40,12,3): dd=cv2.GaussianBlur(w_,(0,0),sg)[...,None]; z=cv2.GaussianBlur(q*w_[...,None],(0,0),sg)/(dd+1e-5); tt=np.clip(dd*4,0,1); o=z if o is None else o*(1-tt)+z*tt
    m=cv2.GaussianBlur(w_,(0,0),.8)[...,None]; q=q*m+o*(1-m)
    lo=cv2.GaussianBlur(q,(0,0),60); q=q-lo+lo*.45+np.array([190,175,162.])*.55 # 束ごとの明るさをそろえる（水色がかった銀）
    # 毛先：太い房が三つ、長さをずらしてまとまる
    rg=np.random.RandomState(40+n); al=np.zeros((H,W),np.float32); cs=np.array([-.55,.0,.55])+rg.uniform(-.08,.08,3); L=np.array([.86,.985,.90])[rg.permutation(3)]
    for k in range(3): wid=.46*np.clip((L[k]-v)/.34,0,1)**.62; cc=cs[k]*(1-.25*v**2)+.05*np.sin(v*6+k*2+n); al=np.maximum(al,(np.abs(U-cc)<wid).astype(np.float32))
    al*=(np.abs(U)<.97-.05*np.sin(v*9+n)**2); O.append(np.dstack([q.clip(0,255),cv2.GaussianBlur(al,(0,0),.8)*255]).astype(np.uint8))
T=np.hstack(O); Image.fromarray(cv2.cvtColor(T,cv2.COLOR_BGRA2RGBA)).save('/home/user/-/vasuto-tomori/src/ji/mayoi_taba.webp',quality=88,method=6,exact=True); al=T[...,3:]/255.; cv2.imwrite('../ev/x9.jpg',(T[...,:3]*al+np.array([90,190,90])*(1-al)).astype(np.uint8))
