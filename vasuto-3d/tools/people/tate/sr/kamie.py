# 髪の切り抜きを、前・横（左）・後ろ・横（右）の四枚にまとめる: python kamie.py 番号 → ../t4/kami番号.png（2048、透明つき）
import cv2,numpy as np,sys
k=sys.argv[1]; U=4; YT=-40; S=300
C={'8':dict(x0=dict(f=350,s=370,b=350),
 cut=dict(f=[[(446,162),(453,172),(470,185),(502,199),(528,187),(544,175),(553,162),(558,168),(556,196),(549,226),(459,226),(451,196)],[(404,262),(404,212),(425,208),(448,207),(478,200),(482,262)],[(524,262),(524,205),(560,205),(590,216),(612,262)],[(468,95),(486,92.5),(486,95.5),(468,98.5)],[(520,90.5),(532,93.5),(545,97.5),(545,100.5),(532,96.5),(520,93.5)]],
  s=[[(455,262),(470,222),(500,205),(520,197),(560,196),(600,199),(625,205),(645,262)],[(400,180),(428,187),(452,193),(476,187),(480,200),(480,262),(400,262)],[(478,214),(500,204),(500,262),(478,262)],[(636,208),(670,208),(670,262),(630,262)],[(400,1000),(401,1000),(401,1001)]],
  b=[[(370,262),(395,226),(430,213),(470,206),(510,203),(550,206),(590,213),(612,226),(640,262)]]),
 eyes=[(465,127.5,18,14.5),(542,126.5,18,14.5)],
 fill=dict(f=[[(566,88),(584,88),(586,112),(566,112)],[(428,90),(446,90),(446,106),(428,106)]],s=[[(554,60),(590,54),(592,72),(575,92),(578,140),(567,140),(566,98),(555,90)]],b=[[(577,90),(593,90),(593,112),(577,112)]]),
 ear=dict(f=[[(422,125),(431,125),(448,150),(448,166),(436,165),(423,150)],[(547,150),(558,166),(572,163),(584,140),(579,123),(569,126),(566,148)]],s=[[(501,112),(511,105),(529,106),(537,118),(534,136),(522,150),(511,149),(502,130)]],b=[]),
 clip=[([(550,58),(592,50),(596,74),(582,96),(550,96)],(-46,-6)),([(560,92),(583,92),(583,143),(560,143)],(22,6))])}[k]
def poly(q,x0,sh): return cv2.fillPoly(np.zeros(sh,np.uint8),[((np.array(p,float)-[x0,YT])*U).astype(np.int32) for p in q],1)>0 if len(q) else np.zeros(sh,bool)
T={}
YOKO={'8':[(415,92),(480,60),(500,112),(500,160),(484,188),(456,193),(430,188),(420,176),(410,150)]} # 横顔も、横の面に絵のまま入れる
for v in 'fsb':
    x0=C['x0'][v]; a=cv2.imread(f'I{k}_{v}.png')[:S*U,x0*U:(x0+S)*U]; m0=np.load(f'm{k}_{v}.npy')[:,x0*U:(x0+S)*U]; m=np.zeros(a.shape[:2],bool); m[:len(m0)]=m0[:S*U]; m[(226+40)*U:]=False; sh=m.shape; I=a.astype(int); sk=I[...,2]>I[...,0]+15
    m&=~poly(C['cut'][v],x0,sh)
    if v=='f':
        for x,y,rx,ry in C['eyes']: e=np.zeros(sh,np.uint8); cv2.ellipse(e,(int((x-x0)*U),int((y-YT)*U)),(int(rx*U),int(ry*U)),0,0,360,1,-1); m&=e==0
    n,lb,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8); m=np.isin(lb,[i for i in range(1,n) if st[i,4]>260])
    n,lb,st,_=cv2.connectedComponentsWithStats((~m).astype(np.uint8),connectivity=4)
    for i in range(1,n): # 毛の中の、光った所や小さなすき間をうめる
        if st[i,4]<2600:
            z=lb==i
            if (sk[z].mean()<.35 and np.median(I[z].min(1))<165) or st[i,4]<60: m|=z
    paper=I.min(2)>238
    m|=poly(C['fill'][v],x0,sh)&(~sk|(v!='f'))&~(paper&(v!='f')); m|=poly(C['ear'][v],x0,sh)&((I[...,2]>I[...,0]+8)|m|(I.max(2)<150))
    L=a.mean(2); bg=cv2.distanceTransform((~cv2.erode((~m).astype(np.uint8),np.ones((9,9))).astype(bool)).astype(np.uint8),cv2.DIST_L2,5); m&=~((L>172)&(bg<46)&~poly(C['fill'][v],x0,sh)) # ふちに残った紙の白
    if v=='s': m|=poly([YOKO[k]],x0,sh)&~(cv2.GaussianBlur(a,(0,0),1.5).min(2)>232)
    T[v]=(a,m)
def pack(a,m): # 透明の外側は、近い毛の色でうめる
    _,lb=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yx=np.zeros((lb.max()+1,2),int); ys,xs=np.where(m); yx[lb[ys,xs]]=np.c_[ys,xs]; e=a[yx[lb][...,0],yx[lb][...,1]]; al=cv2.GaussianBlur(m.astype(np.float32)*255,(0,0),1.1); return cv2.resize(np.dstack([e.astype(np.float32),al]),(1024,1024),interpolation=cv2.INTER_AREA)
a,m=T['s']; r=a.copy(); mr=m.copy(); 
for cl,(dx,dy) in C['clip']: z=poly([cl],C['x0']['s'],m.shape); g=cv2.GaussianBlur(z.astype(np.float32),(0,0),6)[...,None]; g=np.clip(g*2,0,1); sh_=cv2.warpAffine(a,np.float32([[1,0,-dx*U],[0,1,-dy*U]]),a.shape[1::-1]); r=(r*(1-g)+sh_*g).astype(np.uint8); mr|=z&~poly(C['cut']['s'],C['x0']['s'],m.shape) # 反対がわには髪どめがないので、髪でうめる
o=np.vstack([np.hstack([pack(*T['f']),pack(*T['s'])]),np.hstack([pack(*T['b']),pack(r,mr)])]).clip(0,255).astype(np.uint8); cv2.imwrite(f'../t4/kami{k}.png',o); al=o[...,3:]/255.; cv2.imwrite('../ev/ka.jpg',cv2.resize((o[...,:3]*al+np.array([120,200,140])*(1-al)).astype(np.uint8),(1500,1500),interpolation=cv2.INTER_AREA))
