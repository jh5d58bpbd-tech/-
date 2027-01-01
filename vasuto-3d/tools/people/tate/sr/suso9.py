# マヨイのすそ：設定画の裂けた布を、細長い布に分けて切り抜く → vasuto-tomori/src/ji/mayoi_suso.webp（横に12枚）
# 前4（左外・左内・右内・右外）、横3（前・中・後。反対がわは裏返し）、後ろ5
import cv2,numpy as np
from PIL import Image
S=4; Y0,Y1=735,1072; TW,TH=170,680
TILE=[('f',262,336),('f',330,404),('f',598,668),('f',664,742),('s',425,512),('s',505,596),('s',590,706),('b',290,378),('b',370,462),('b',454,546),('b',538,630),('b',622,710)]
I={v:cv2.imread(f'I9_{v}.png') for v in 'fsb'}; out=[]
for n,(v,x0,x1) in enumerate(TILE):
    a=I[v]; p=a[(Y0+40)*S:(Y1+40)*S,int(x0*S):int(x1*S)].astype(np.float32); mn=p.min(2); sp=p.max(2)-mn
    kami=((mn>243)&(sp<9)).astype(np.uint8); kami=cv2.morphologyEx(kami,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); nb,lb,st,_=cv2.connectedComponentsWithStats(kami); kami=np.isin(lb,[i for i in range(1,nb) if st[i,4]>500]) # 紙。布の中の白い粒は残す
    hada=cv2.dilate(((p[...,2]-p[...,0]>16)&(p[...,2]>125)).astype(np.uint8),np.ones((5,5),np.uint8)); hada[:int((960-Y0)*S)]=0; kami=kami|(hada>0); al=1-cv2.dilate(kami.astype(np.uint8),np.ones((7,7),np.uint8)).astype(np.float32); al[:int((800-Y0)*S)]=1
    nb,lb,st,_=cv2.connectedComponentsWithStats((al>.5).astype(np.uint8)); al=np.isin(lb,[i for i in range(1,nb) if st[i,4]>2500 and st[i,1]<(900-Y0)*S]).astype(np.float32)
    h,w=al.shape; vv=np.linspace(0,1,h)[:,None]; u=np.linspace(-1,1,w)[None]; rg=np.random.RandomState(n+5); q=rg.rand(6)*6.28
    rip=np.clip((vv-.18)/.82,0,1); nz=.5+.3*np.sin(vv*23+q[0])+.2*np.sin(vv*61+q[1]); e=1-rip**1.1*(.16+.20*nz); nl=.5+.3*np.sin(vv*19+q[2])+.2*np.sin(vv*53+q[3]); el=1-rip**1.1*(.16+.20*nl); al*=((u<e)&(u>-el)) # 両わきは、下へ行くほどほつれて細く
    last=.97-.30*np.abs(u-.35*np.sin(q[4]))**1.25-.07*np.abs(np.sin(u*5.5+q[5])); al*=(vv<last)
    nuri=al*(1-cv2.dilate(kami.astype(np.uint8),np.ones((9,9),np.uint8))); w_=nuri.copy(); o=None
    for sg in(40,10,3): d=cv2.GaussianBlur(w_,(0,0),sg)[...,None]; z=cv2.GaussianBlur(p*w_[...,None],(0,0),sg)/(d+1e-5); t=np.clip(d*4,0,1); o=z if o is None else o*(1-t)+z*t
    m=cv2.erode(nuri,np.ones((5,5)))[...,None]; c=p*m+o*(1-m); out.append(cv2.resize(np.dstack([c.clip(0,255),cv2.GaussianBlur(al,(0,0),1.2)*255]),(TW,TH),interpolation=cv2.INTER_AREA).clip(0,255).astype(np.uint8)); print(n,v,al.mean().round(2))
T=np.hstack(out); T=np.hstack([T,np.zeros((TH,2048-T.shape[1],4),np.uint8)]); Image.fromarray(cv2.cvtColor(T,cv2.COLOR_BGRA2RGBA)).save('/home/user/-/vasuto-tomori/src/ji/mayoi_suso.webp',quality=88,method=6,exact=True)
al=T[...,3:]/255.; cv2.imwrite('../ev/x9.jpg',(T[...,:3]*al+np.array([90,150,90])*(1-al)).astype(np.uint8))
