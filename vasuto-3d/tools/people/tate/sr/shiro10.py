# すその外がわに垂れる、白い長い裂け布：水彩の設定画の布を切り抜く → vasuto-tomori/src/ji/mayoi_shiro.webp（横に6枚）
import cv2,numpy as np,sys
from PIL import Image
A=cv2.imread(sys.argv[1]); W,H=170,680; O=[]
for n,(x0,x1,y0,y1) in enumerate([(962,1004,1150,1325),(988,1034,1130,1325),(1060,1106,1130,1322),(1072,1116,1120,1300),(214,258,392,566),(738,790,1170,1330)]):
    q=cv2.resize(A[y0:y1,x0:x1],(W,H),interpolation=cv2.INTER_LANCZOS4).astype(np.float32).clip(0,255); v=np.linspace(0,1,H)[:,None]; u=np.linspace(-1,1,W)[None]; rg=np.random.RandomState(n+11); al=np.zeros((H,W),np.float32)
    q=q*.55+cv2.GaussianBlur(q,(0,0),sigmaX=.8,sigmaY=12)*.45 # たての布目にならす
    lo=cv2.GaussianBlur(q,(0,0),sigmaX=30,sigmaY=60); ai=np.clip((lo[...,:1]-lo[...,2:]-26)/50,0,1)*np.clip((v[...,None]-.45)*4,0,1); q=q-lo+(lo*.30+np.array([212,206,204.])*.70)*(1-ai)+lo*ai # 生成りの白にそろえ、藍は先だけに残す
    for j in range(4): # 裂けた細い布が四本、長さをずらして
        c=-.72+.48*j+rg.uniform(-.06,.06); L=rg.uniform(.66,.99); s=rg.uniform(.22,.42); w=.40*np.clip((L-v)/(L-s),0,1)**.45*(1+.14*np.sin(v*31+j*2+n)+.08*np.sin(v*67+j)); c=c+.05*np.sin(v*6+j+n)*v; al=np.maximum(al,np.clip((w-np.abs(u-c))*W*.5+.5,0,1)*(v<L))
    top=.02+.05*np.abs(np.sin(u*6+n)); al*=(v>top)*(np.abs(u)<.985); O.append(np.dstack([q.clip(0,255),al*255]).astype(np.uint8))
T=np.hstack(O); Image.fromarray(cv2.cvtColor(T,cv2.COLOR_BGRA2RGBA)).save('/home/user/-/vasuto-tomori/src/ji/mayoi_shiro.webp',quality=86,method=6,exact=True); a=T[...,3:]/255.; cv2.imwrite(sys.argv[2],(T[...,:3]*a+np.array([90,110,90])*(1-a)).astype(np.uint8))
