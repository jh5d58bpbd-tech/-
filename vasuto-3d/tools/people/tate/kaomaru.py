# 仲間の丸い顔。会話の立ち姿から、顔のところだけを切り出す
import cv2,numpy as np,sys,os
D='/home/user/-/vasuto-tomori/src/art/'; O='/home/user/-/vasuto-tomori/src/kao/'; os.makedirs(O,exist_ok=True)
# 顔の中心 x,y と半径（絵の幅・高さに対する割合。None は頭の輪郭から）
M=dict(yuki=(0,.3),aya=(-.6,.55),neo=(-.35,.8),matsu=(0,.55),machi=(0,.25),oto=(0,.25),cosmos=(0,.3),ame=(.05,.7),mori=(-.5,.8),nami=(.2,.75),yoi=(0,.15)); F={'yoi':(.47,.20,.15),'mayoi':(370/772,262/860,.135),'tsuki':(262/796,118/860,.115)}; F.update(eval(sys.argv[1]) if len(sys.argv)>1 else {}); L=[]
for n in 'yuki moku aya neo matsu machi hoshi oto cosmos cat ame tsuki mori nami yoi ren ena rino mayoi'.split():
    a=cv2.imread(D+n+'.webp',-1); h,w=a.shape[:2]; al=a[...,3]>128
    if n in F: x,y,r=F[n][0]*w,F[n][1]*h,F[n][2]*h
    else:
        t=np.where(al.any(1))[0][0]; r=(.13 if n not in('moku','cat') else .26)*h; b=al[t:int(t+2*r)]; x=np.where(b.any(0))[0]; x=(np.nonzero(b)[1]).mean(); y=t+r
    dx,dy=M.get(n,(0,0)); x+=dx*r; y+=dy*r; r=int(r); p=cv2.copyMakeBorder(a,r,r,r,r,cv2.BORDER_CONSTANT,value=(0,0,0,0)); c=p[int(y):int(y)+2*r,int(x):int(x)+2*r]; c=cv2.resize(c,(144,144),interpolation=cv2.INTER_AREA); k=c[...,3:]/255.; c=(c[...,:3]*k+np.array([74,44,38])*(1-k)).astype(np.uint8); cv2.imwrite(O+n+'.webp',c,[cv2.IMWRITE_WEBP_QUALITY,84]); L.append(c)
cv2.imwrite('ev/kao.jpg',np.vstack([np.hstack(L[:8]),np.hstack(L[8:]+[L[0]*0])]))
