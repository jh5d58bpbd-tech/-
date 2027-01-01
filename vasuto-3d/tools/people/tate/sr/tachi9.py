# マヨイの会話の立ち絵。元のイラスト（07）の全身図の上半分に、同じ絵の大きな顔を、目とあごで合わせて重ねる → src/art/mayoi.webp
import cv2,numpy as np
from PIL import Image
A=cv2.imread('o9t.png').astype(np.float32); B=cv2.imread('o9u.png').astype(np.float32); H,W=A.shape[:2]
M=cv2.getAffineTransform(np.float32([(830,960),(1190,860),(1090,1320)]),np.float32([(478,425),(568,385),(553,515)])); b=cv2.warpAffine(cv2.GaussianBlur(B,(0,0),1.1),M,(W,H),flags=cv2.INTER_AREA,borderValue=(253,253,253))
# 小さい絵の角は消し、大きな絵の角だけにする
e=np.zeros((H,W),np.uint8)
for p in ([(378,200),(400,205),(462,290),(440,330),(398,312)],[(505,146),(540,140),(588,270),(560,306),(514,230)]): cv2.fillPoly(e,[np.array(p,np.int32)],255)
A=cv2.inpaint(A.astype(np.uint8),cv2.dilate(e,np.ones((9,9))),7,cv2.INPAINT_TELEA).astype(np.float32)
m=np.zeros((H,W),np.float32); P=np.array([(420,262),(450,222),(500,210),(540,210),(566,216),(610,226),(650,262),(676,310),(690,360),(692,420),(676,470),(640,508),(606,500),(588,520),(556,524),(520,500),(480,486),(452,520),(430,560),(408,560),(392,480),(396,380),(400,320),(384,262)],np.int32); cv2.fillPoly(m,[P],1); m=cv2.GaussianBlur(m,(0,0),5); t=np.zeros((H,W),np.float32)
for p in ([(500,222),(520,232),(565,370),(690,455),(700,600),(590,575),(530,470),(497,330)],[(985,70),(1005,62),(1062,170),(1150,300),(1270,375),(1210,450),(1080,395),(1008,270)]): cv2.fillPoly(t,[(np.array(p)@M[:,:2].T+M[:,2]).round().astype(np.int32)],1)
m=np.maximum(m,cv2.GaussianBlur(t,(0,0),1.3))[...,None]
# 明るさを、体の絵に合わせる
r=(m[...,0]>.9); g=(A[r].mean(0)/b[r].mean(0)); print(g,M[:,:2]); b=b*(.5+.5*g); O=A*(1-m)+b*m; O=O.clip(0,255)
# 紙の白を透明に：まず、外とつながった白。人と傘の中は残す
mn=O.min(2); sa=O.max(2)-mn; body=np.zeros((H,W),np.uint8)
for p in ([(360,560),(480,500),(660,500),(790,590),(880,790),(930,960),(1010,1180),(1040,1247),(150,1247),(215,1000),(260,760),(330,620)],[(52,190),(70,110),(190,60),(330,26),(500,26),(700,60),(900,160),(1060,290),(1119,380),(1119,560),(990,650),(860,664),(700,560),(360,560),(180,480),(60,330)]): cv2.fillPoly(body,[np.array(p,np.int32)],1)
wh=((mn>226)&(sa<22)).astype(np.uint8); ink=1-wh; k=cv2.morphologyEx(ink,cv2.MORPH_CLOSE,np.ones((9,9))); nb,lb,st,_=cv2.connectedComponentsWithStats(1-k,connectivity=4); ed=set(np.unique(np.r_[lb[0],lb[-1][:160],lb[:,0],lb[:,-1]]))-{0}; out=np.isin(lb,[i for i in ed]+[i for i in range(1,nb) if st[i,4]>500 and body[lb==i].mean()<.5]); out=cv2.dilate(out.astype(np.uint8),np.ones((5,5)))>0; out&=(body==0)|(mn>236)
# 外がわの細い毛・糸・しぶき：白にまざった割合で抜く
al=np.ones((H,W),np.float32); soft=((body==0)|out); a_=np.clip((250-mn)/120,0,1); al[soft]=a_[soft]; nb,lb,st,_=cv2.connectedComponentsWithStats((al>.1).astype(np.uint8)); big=1+np.argmax(st[1:,4]); al[(lb!=big)]=0; al=cv2.GaussianBlur(al,(0,0),.7)
c=np.where((al>.02)[...,None],(O-250*(1-al[...,None]))/np.maximum(al[...,None],.02),O).clip(0,255); soft_=cv2.GaussianBlur(soft.astype(np.float32),(0,0),1)[...,None]; c=c*soft_+O*(1-soft_)
T=np.dstack([c,al*255]).clip(0,255).astype(np.uint8); s=860/H; pm=T.astype(np.float32); pm[...,:3]*=pm[...,3:]/255; pm=cv2.resize(pm,(round(W*s),860),interpolation=cv2.INTER_AREA); q=pm.copy(); q[...,:3]/=np.maximum(pm[...,3:]/255,1e-3); q=q.clip(0,255).astype(np.uint8)
Image.fromarray(cv2.cvtColor(q,cv2.COLOR_BGRA2RGBA)).save('/home/user/-/vasuto-tomori/src/art/mayoi.webp',quality=90,method=6); k_=q[...,3:]/255.; v=(q[...,:3]*k_+np.array([90,50,40])*(1-k_)).astype(np.uint8); f=cv2.resize(v[90:390,230:530],(860,860),interpolation=cv2.INTER_CUBIC); cv2.imwrite('../ev/x1.jpg',np.hstack([v,f])); print(q.shape)
