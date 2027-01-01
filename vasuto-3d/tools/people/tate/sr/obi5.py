# ヨイの帯の結び：設定画の後ろ姿の結びを、まっすぐに起こして明るさを整える: python obi5.py
import cv2,numpy as np
a=cv2.imread('I5_b.png')[...,:3].astype(np.float32); W,H=420,480
t=np.linspace(0,1,W); top=np.interp(t,[0,.15,.3,.55,.8,1],[2300,2205,2165,2150,2190,2290]); xl=np.interp(np.linspace(0,1,H),[0,.5,1],[1905,1990,2080]); xr=np.interp(np.linspace(0,1,H),[0,.3,.6,1],[2725,2800,2880,2840])
s=np.linspace(0,1,H)[:,None]; X=xl[:,None]*(1-t)+xr[:,None]*t; Y=top*(1-s)+3190*s; o=cv2.remap(cv2.GaussianBlur(a,(0,0),.8),X.astype(np.float32),Y.astype(np.float32),cv2.INTER_AREA if 0 else 1)
g=(o/255.)**.74*255*1.06; m=g.mean(2,keepdims=True); g=m+(g-m)*1.18; g+=.5*(g-cv2.GaussianBlur(g,(0,0),3)); g[...,0]=np.minimum(g[...,0],g[...,2]*1.05+12)
e=np.minimum(np.minimum(t,1-t)*W,s[:,0][:,None]*H*3)[...,None]; g*=.72+.28*np.clip(e/26,0,1)
b=np.full((2400,2000,3),255,np.float32); b[730:730+H,790:790+W]=g.clip(0,246); cv2.imwrite('../t4/obi5.png',b.astype(np.uint8)); cv2.imwrite('../ev/w14.jpg',g.clip(0,255).astype(np.uint8))
