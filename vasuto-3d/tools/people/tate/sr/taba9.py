# 長い髪の束。設定画の流れる髪を、中心の線に沿ってまっすぐに伸ばす → vasuto-tomori/src/ji/mayoi_taba.webp（束4本、根もとが上）
import cv2,numpy as np
from scipy.ndimage import gaussian_filter1d
from PIL import Image
A=cv2.imread('o9nagare.png'); B=cv2.imread('o9s.png'); H,W=1024,256
S=[(B,[(672,740),(715,930),(790,1110),(870,1290),(930,1480),(975,1680),(1000,1880)],(66,86,84,80,78,74,60)),
   (B,[(740,760),(830,960),(930,1140),(1010,1320),(1060,1500),(1085,1680),(1070,1840)],(60,62,52,46,44,42,36)),
   (A,[(985,350),(840,500),(690,620),(560,760),(460,930),(430,1110),(480,1300)],(70,66,70,64,52,44,34)),
   (B,[(655,780),(685,960),(735,1120),(790,1290),(830,1460),(850,1640),(870,1800)],(40,46,50,54,52,46,40))]
O=[]
for n,(im,P,wd) in enumerate(S):
    P=np.array(P,float); t=np.linspace(0,len(P)-1,H); c=np.stack([gaussian_filter1d(np.interp(t,np.arange(len(P)),P[:,i]),50,mode='nearest') for i in(0,1)],1); w=np.interp(t,np.arange(len(P)),wd); d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); nx,ny=-d[:,1],d[:,0]; u=np.linspace(1,-1,W)
    mx=(c[:,:1]+nx[:,None]*w[:,None]*u).astype(np.float32); my=(c[:,1:]+ny[:,None]*w[:,None]*u).astype(np.float32); q=cv2.remap(im,mx,my,cv2.INTER_CUBIC).astype(np.float32)
    I=q; mxx=I.max(2); hair=((I[...,0]-I[...,2]>7)&(mxx<246)&(I[...,0]-I[...,2]<78)&(mxx>95))|((mxx<150)&(I[...,0]>I[...,2]+4)&(mxx>50)); al=hair.astype(np.float32)
    v=np.linspace(0,1,H)[:,None]; rg=np.random.RandomState(n+3); ph=rg.rand(6)*6.28; e=1-.16*np.sin(v*9+ph[0])**2-.55*np.clip((v-.72)/.28,0,1)**1.4; side=np.abs(u)[None]<e # ふちは細く、先はとがる
    tip=v<(1-.34*np.abs(np.sin(u[None]*7+ph[1]))*(.35+.65*np.abs(u[None]))-.05*np.abs(np.sin(u[None]*23+ph[2]))); al*=side*tip; al=cv2.morphologyEx(al,cv2.MORPH_CLOSE,np.ones((9,5))); nb,lb,st,_=cv2.connectedComponentsWithStats((al>.5).astype(np.uint8)); al=np.isin(lb,[i for i in range(1,nb) if st[i,4]>1200]).astype(np.float32)
    w_=al.copy(); o=None
    for sg in(30,8,2): dd=cv2.GaussianBlur(w_,(0,0),sg)[...,None]; z=cv2.GaussianBlur(q*w_[...,None],(0,0),sg)/(dd+1e-5); tt=np.clip(dd*4,0,1); o=z if o is None else o*(1-tt)+z*tt
    a=cv2.GaussianBlur(al,(0,0),.8)[...,None]; c_=o*(1-np.clip(a*2-1,0,1))+q*np.clip(a*2-1,0,1); O.append(np.dstack([c_.clip(0,255),a*255]).astype(np.uint8)); print(n,al.mean().round(2))
G=O[0]; al0=(G[...,3]>128); B0=G[...,:3].astype(np.float32); vv=np.linspace(0,1,H)[:,None]; O=[]
for n,(x0,x1,fl,e0,tp) in enumerate([(34,236,0,.97,.80),(40,150,0,.94,.86),(120,232,1,.93,.74),(70,190,1,.95,.92)]):
    mx=np.repeat(np.linspace(x0,x1,W)[None],H,0); mx+= (np.linspace(26,0,H)[:,None])*(np.linspace(1,0,W)[None]); my=np.repeat((np.linspace(0,1,H)**(1.0+.12*n)*[780,700,760,720][n])[:,None],W,1)
    if fl: mx=mx[:,::-1]
    q=cv2.remap(B0,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC); ok=cv2.remap(cv2.erode((al0&(B0[...,0]-B0[...,2]>14)&(B0.max(2)<232)).astype(np.float32),np.ones((5,5))),mx.astype(np.float32),my.astype(np.float32),1)>.6
    w_=ok.astype(np.float32); o=None
    for sg in(30,8,2): dd=cv2.GaussianBlur(w_,(0,0),sg)[...,None]; z=cv2.GaussianBlur(q*w_[...,None],(0,0),sg)/(dd+1e-5); tt=np.clip(dd*4,0,1); o=z if o is None else o*(1-tt)+z*tt
    q=np.where(ok[...,None],q,o); u=np.linspace(-1,1,W)[None]; rg=np.random.RandomState(20+n); ph=rg.rand(5)*6.28; e=e0-.10*np.sin(vv*8+ph[0])**2-.50*np.clip((vv-.50)/.50,0,1)**1.5
    c0=.10*np.sin(vv*5+ph[1])*vv; lim=tp+.10-.10*np.abs(np.sin(u*3.6+ph[2]))-.03*np.abs(np.sin(u*13+ph[3]))-.34*np.abs(u-.2*np.sin(ph[4]))**1.5; al=((np.abs(u-c0)<e)&(vv<np.clip(lim,.3,.985))).astype(np.float32)
    for g_ in range(2): gx=rg.uniform(-.7,.7)+.12*np.sin(vv*7+g_*2); y0=rg.uniform(.62,.76); al*=1-((np.abs(u-gx)<.030*np.clip((vv-y0)/.2,0,1))).astype(np.float32) # 束の間の切れ目
    hi=1+.10*(1-np.abs(u))-.14*np.abs(u)**4; O.append(np.dstack([(q*hi[...,None]).clip(0,255),cv2.GaussianBlur(al,(0,0),.8)*255]).astype(np.uint8))
T=np.hstack(O); Image.fromarray(cv2.cvtColor(T,cv2.COLOR_BGRA2RGBA)).save('/home/user/-/vasuto-tomori/src/ji/mayoi_taba.webp',quality=88,method=6,exact=True); al=T[...,3:]/255.; cv2.imwrite('../ev/x9.jpg',(T[...,:3]*al+np.array([90,190,90])*(1-al)).astype(np.uint8))
