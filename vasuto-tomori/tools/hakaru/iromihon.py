# 色見本：設定画そのものから、髪・目・服・飾りの色を読む → docs/iro/（文字なし。値は表で残す）
import cv2,numpy as np,json
F={'rino':'02','ena':'03','ren':'04','mori':'05'}; O=[]; T={}
for i,f in F.items():
    a=cv2.imread(f'in_7fd09/{f}.jpg'); m=a.min(2)<232; px=cv2.cvtColor(a[m][None].astype(np.float32)/255,cv2.COLOR_BGR2LAB)[0]
    rs=np.random.RandomState(1); s=px[rs.choice(len(px),40000)].astype(np.float32); cv2.setRNGSeed(1); _,l,c=cv2.kmeans(s,9,None,(3,60,.1),4,cv2.KMEANS_PP_CENTERS); n=np.bincount(l[:,0],minlength=9)/len(l); o=np.argsort(-n)
    rgb=(cv2.cvtColor(c[o][None],cv2.COLOR_LAB2BGR)[0]*255).clip(0,255).astype(int); T[i]=[('#%02x%02x%02x'%tuple(v[::-1]),round(float(k)*100)) for v,k in zip(rgb,n[o])]
    im=cv2.resize(a,(480,600),interpolation=cv2.INTER_AREA); b=np.full((600,300,3),255,np.uint8)
    for j,v in enumerate(rgb): y,x=divmod(j,3); cv2.rectangle(b,(15+x*92,50+y*170),(95+x*92,200+y*170),[int(q) for q in v],-1,cv2.LINE_AA)
    O.append(np.hstack([im,b]))
cv2.imwrite('ev/iro.jpg',np.vstack([np.hstack(O[:2]),np.hstack(O[2:])]),[1,92]); print(json.dumps(T))
w=[cv2.imread(f'ev/w1_{i}0.png') for i in F]; s=np.hstack([cv2.resize(x,(75,90),interpolation=cv2.INTER_AREA) for x in w]); cv2.imwrite('ev/chiisai.png',cv2.resize(s,None,fx=3,fy=3,interpolation=cv2.INTER_NEAREST))
