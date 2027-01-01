import cv2,numpy as np
from dai9 import *
Z=np.load('dai9.npz'); O={v:Z[v].copy() for v in 'fsb'}; C={}; X=lambda x:int(round(x*S)); Yy=lambda y:int(round((y+40)*S))
def ire(a,src,P,s=8): return mix(a,src,poly(P),s)
def kutsu(a,box,cxs,y,flips): # くつを片方ずつ置く
    x0,y0,x1,y1=box; p=a[Yy(y0):Yy(y1),X(x0):X(x1)].copy(); return p
def kage(p,y0): # くつの下の、うすい影は入れない
    y=np.arange(p.shape[0])[:,None]/S+y0; return np.where(y>1090,paper(p,62),paper(p,16)).astype(np.uint8)*255
# ── 前
Y0_=990
a=O['f']; m=cv2.flip(a,1)
a=ire(a,m,[[(100,-40),(405,-40),(408,366),(392,372),(392,1200),(100,1200)]],6)
bx=(476,990,541,1200); p=a[Yy(990):Yy(1200),X(476):X(541)].copy(); a[Yy(1003):,X(425):X(575)]=253; a[Yy(1100):,X(395):X(605)]=253
pm=kage(p,Y0_); pm=cv2.morphologyEx(pm,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
for cx,fl in((449,1),(551,0)):
    q,qm=(p[:,::-1],pm[:,::-1]) if fl else (p,pm); x=X(cx)-p.shape[1]//2; r=a[Yy(990):Yy(990)+p.shape[0],x:x+p.shape[1]]; w=(qm>0)&(~paper(r,16)); r[w]=q[w]
C['f']=a; PF=[(470,150),(530,150),(580,170),(612,205),(640,235),(655,285),(690,335),(676,345),(702,420),(722,480),(745,560),(764,600),(745,650),(735,700),(750,780),(765,860),(740,980),(660,1085),(600,1060),(590,1000),(595,1200),(405,1200),(410,1000),(400,1000),(340,1085),(260,980),(235,860),(250,780)]
PF+=[(1000-x,y) for x,y in PF[13:2:-1]]+[(420,170)]
# ── 横（左向き）
a=O['s']; a[poly([[(553,1003),(598,985),(622,1040),(660,1060),(700,1130),(700,1200),(553,1200)]])>0]=253
C['s']=a; PS=[(470,178),(520,182),(560,210),(600,265),(612,340),(620,430),(640,470),(642,600),(690,690),(735,800),(765,900),(745,960),(690,1095),(610,1070),(560,1000),(560,1200),(395,1200),(470,1100),(470,1010),(395,1000),(355,960),(345,850),(385,600),(385,500),(405,440),(420,372),(425,330),(440,265),(455,215)]
# ── 後ろ
a=O['b']; m=cv2.flip(a,1); a=ire(a,m,[[(597,-40),(900,-40),(900,1200),(608,1200)]],8)
Y0_=1000; p=a[Yy(1000):Yy(1200),X(468):X(546)].copy(); a[Yy(1012):,X(400):X(620)]=253; pm=kage(p,Y0_); pm=cv2.morphologyEx(pm,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
for cx,fl in((449,1),(551,0)):
    q,qm=(p[:,::-1],pm[:,::-1]) if fl else (p,pm); x=X(cx)-p.shape[1]//2; r=a[Yy(1000):Yy(1000)+p.shape[0],x:x+p.shape[1]]; w=(qm>0)&(~paper(r,16)); r[w]=q[w]
C['b']=a; PB=[(440,170),(560,170)]+[(595,215),(630,280),(650,335),(655,345),(675,430),(715,560),(680,610),(675,700),(712,800),(740,900),(700,990),(640,1060),(600,1040),(598,1200),(402,1200),(400,1040),(350,1060),(300,990),(262,900),(300,800),(325,700),(320,610),(285,560),(325,430),(345,345),(350,335),(370,280),(405,215)]
# ── 頭
A=np.float32([[.371,.0331],[.128,.336]]); e=np.float32([410,468]); t=np.float32([500,123.5])-A@e; hf=warp(cv2.imread('o9mf.png'),[[A[0,0]*S,A[0,1]*S,t[0]*S],[A[1,0]*S,A[1,1]*S,(t[1]+40)*S]])
b=cv2.imread('o9ms.png'); yy,xx=np.mgrid[0:WH[1],0:WH[0]].astype(np.float32); uy=yy/S-40; ux=xx/S; sy=np.where(uy>123,425+(uy-123)/.307,425+(uy-123)/.405); sx=333+(ux-470)/.37; hs=cv2.remap(b,sx,sy.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=D)
b=cv2.imread('o9hb.png'); q=2.96/8; hb=warp(b,[[q*S,0,(500+(795-837)*2.96)*S],[0,q*S,((388-397)*2.96+40)*S]]); print(b.shape)
H=dict(f=hf,s=hs,b=hb); np.savez_compressed('gatt9.npz',**{k:v for k,v in C.items()},**{'h'+k:v for k,v in H.items()},**{'m'+k:poly([p]) for k,p in dict(f=PF,s=PS,b=PB).items()})
def grid(g,x0,x1,y0,y1,z,st=50):
    o=cv2.resize(g[int((y0+40)*S):int((y1+40)*S),x0*S:x1*S],None,fx=z/S,fy=z/S,interpolation=cv2.INTER_AREA)
    for t in range((x0//st+1)*st,x1,st): x=int((t-x0)*z); cv2.line(o,(x,0),(x,9999),(0,150,255),1); cv2.putText(o,str(t),(x+2,10),0,.35,(0,0,255),1)
    for t in range((y0//st+1)*st,y1,st): y=int((t-y0)*z); cv2.line(o,(0,y),(9999,y),(0,150,255),1); cv2.putText(o,str(t),(0,y-1),0,.35,(0,0,255),1)
    return o
vis=[]
for v in 'fsb': g=C[v].copy(); g[poly([dict(f=PF,s=PS,b=PB)[v]])==0]=(150,220,150); vis.append(cv2.resize(g[640:],(1000,1200),interpolation=cv2.INTER_AREA)[:,180:820])
cv2.imwrite('../ev/x8.jpg',np.hstack(vis)); cv2.imwrite('../ev/x9.jpg',np.hstack([grid(H[v],350,664,-40,260,2.2,20) for v in 'fsb']))
