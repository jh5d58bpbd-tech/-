# 設定画の四方向から髪だけを取り出し、髪のない所はまわりの毛の色でうめた絵 → yuki_kami.webp（2048×2048、前・右・後ろ・左）
import numpy as np,cv2; from PIL import Image; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; O=[220,300,620,400]; out=np.zeros((2048,2048,3),np.float32); chk=[]
for v in range(4):
    im=cv2.copyMakeBorder(cv2.imread(S+f'n9/R00_{v}.png'),20,0,0,0,cv2.BORDER_REPLICATE).astype(np.float32); h=np.pad(np.load(S+f'f1/hair_{v}.npy'),((20,0),(0,0))); b,g,r=[im[...,k] for k in range(3)]; mn,mx=im.min(2),im.max(2)
    skin=(r-b>20)&(g>b-4)&(r>90)|(r-b>75); dark=mx<128; h[:(330 if v else 250)]=1; blue=(b-r>42)&(mx<200)|((b-r>26)&(mx<150)); ok=(h>0)&~cv2.dilate((skin|dark|blue).astype(np.uint8),np.ones((7,7))).astype(bool); ok=cv2.morphologyEx(ok.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3))); n_,l_,st,_=cv2.connectedComponentsWithStats(ok); ok=np.isin(l_,1+np.where(st[1:,4]>500)[0]).astype(np.uint8)
    c=im[:1240,O[v]:O[v]+1000]; k=ok[:1240,O[v]:O[v]+1000].astype(np.float32); k=cv2.erode(k,np.ones((3,3)))
    o=c*k[...,None]; d=k.copy(); soft=cv2.GaussianBlur(k,(0,0),1.2)*k; f=np.zeros_like(c); w=np.zeros(k.shape,np.float32)
    for s in(2,4,8,16,40,110): # 近い毛の色から順に、流れ（縦）へ長くのばしてうめる
        bw=cv2.GaussianBlur(k,(0,0),s*.45,sigmaY=s*1.5); bc=cv2.GaussianBlur(o,(0,0),s*.45,sigmaY=s*1.5)/(bw[...,None]+1e-6); t=(1-w)*np.clip(bw*6,0,1); f+=bc*t[...,None]; w+=t
    f+=(1-w)[...,None]*np.array([216,209,212]); gm=f.mean(2,keepdims=True); iw=np.interp(np.arange(1240)[:,None,None]-20.,[350,850],[.25,.85]); iro=f/gm; iro=1+(iro-1)*1.25; f=(gm*.6+212*.4)*([1.01,.982,.992]*(1-iw)+iro*iw); rn=np.random.default_rng(v).normal(size=k.shape).astype(np.float32); rn=cv2.GaussianBlur(rn,(0,0),1.3,sigmaY=45); rn/=rn.std(); f*=1+.035*rn[...,None]
    yy_=np.arange(1240)[:,None,None]-20.; ks=np.interp(yy_,[250,760],[.35,(1.45,1.35,1.2,1.3)[v]]); cg=c.mean(2,keepdims=True); c0_=c; c=cg*[1.012,.985,.997]*(1-ks)+c*ks # 縁の桃と水色はゲームの光で付けるので、絵の方は抑える
    r_=c*soft[...,None]+f*(1-soft[...,None]); t=cv2.resize(r_,(1024,1024),interpolation=cv2.INTER_AREA); out[(v//2)*1024:(v//2)*1024+1024,(v%2)*1024:(v%2)*1024+1024]=t; chk.append(cv2.resize(np.vstack([c0_,r_]),(480,1190)))
Image.fromarray(out.clip(0,255).astype(np.uint8)[...,::-1]).save('yuki_kami.webp',quality=88,method=6); cv2.imwrite(S+'ev/D2.jpg',np.hstack(chk))
