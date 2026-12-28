# レン・エナ・リノの会話の立ち姿。設定画から切り抜くだけ（描き足しはしない）
import cv2,numpy as np
from dai import bg,S
O='/home/user/-/vasuto-tomori/src/art/'; I=S+'in_98534/'; g=[]
def out(n,im,a,cut):
    a=a.astype(np.float32); ys=np.where(a.max(1)>.2)[0]; b=int(ys[0]+(ys[-1]-ys[0])*cut); im=im[ys[0]:b].astype(np.float32); a=a[ys[0]:b]; xs=np.where(a.max(0)>.2)[0]; im=im[:,xs[0]:xs[-1]+1]; a=a[:,xs[0]:xs[-1]+1,None]; h=860; sz=(int(im.shape[1]*h/im.shape[0]),h); up=h>im.shape[0]; p=cv2.resize(im*a,sz,interpolation=cv2.INTER_CUBIC if up else cv2.INTER_AREA); A=cv2.resize(a,sz,interpolation=cv2.INTER_LINEAR if up else cv2.INTER_AREA)[...,None]; r=np.clip(np.dstack([p/np.maximum(A,.02),A*255]),0,255).astype(np.uint8); cv2.imwrite(O+n+'.webp',r,[cv2.IMWRITE_WEBP_QUALITY,84]); g.append((r[...,:3]*(r[...,3:]/255.)+np.array([70,45,60])*(1-r[...,3:]/255.)).astype(np.uint8))
def paper(im,lo,hi,hole,keep=(),thin=()):
    # 外から続く紙だけを抜き、縁に残る紙の色を引き算で取る
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32); d=np.linalg.norm((lab-np.median(lab[:12].reshape(-1,3),0))*[.8,1.3,1.3],axis=2); p=np.median(im[:12].reshape(-1,3).astype(np.float32),0)
    for x0,y0,x1,y1,k in thin: d[y0:y1,x0:x1]*=k
    n,l,st,_=cv2.connectedComponentsWithStats((d<lo+3).astype(np.uint8),connectivity=4); e=np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]); o=np.isin(l,[k for k in range(1,n) if k in e or (hole and st[k,4]>hole)])
    for q in keep: o&=cv2.fillPoly(np.zeros(o.shape,np.uint8),[P(*q)],1)==0
    m=(~o).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+st[1:,4].argmax()).astype(np.uint8)
    near=cv2.distanceTransform(m,cv2.DIST_L2,5)<4; a=np.where(m>0,np.where(near,np.clip((d-lo)/(hi-lo),0,1),1),0); A=np.maximum(a,.15)[...,None]; im[:]=np.where((near&(m>0))[...,None],np.clip((im-(1-A)*p)/A,0,255),im); return a
P=lambda *q:np.array(q,np.int32)
T=cv2.imread(I+'f01.webp')[0:860,0:505]
M=np.full(T.shape[:2],cv2.GC_BGD,np.uint8)
cv2.fillPoly(M,[P((135,60),(200,18),(300,20),(355,80),(360,180),(410,230),(480,310),(500,420),(504,520),(470,600),(440,700),(504,860),(60,860),(100,720),(40,770),(0,870),(0,800),(70,680),(80,540),(130,400),(150,280),(230,220),(150,160))],int(cv2.GC_PR_BGD))
F=P((170,60),(215,40),(290,45),(335,95),(340,170),(350,200),(420,270),(470,330),(480,430),(470,510),(400,600),(400,690),(420,760),(400,820),(120,820),(140,700),(150,600),(100,690),(75,690),(95,560),(150,410),(170,300),(240,230),(235,205),(180,160)); cv2.fillPoly(M,[F],int(cv2.GC_PR_FGD)); q=cv2.fillPoly(np.zeros_like(M),[F],1); M[cv2.erode(q,np.ones((21,21)))>0]=cv2.GC_FGD
cv2.grabCut(T,M,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); a=((M==1)|(M==3)).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(a); a=(l==1+st[1:,4].argmax()).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((3,3))); out('ren',T,cv2.GaussianBlur(a.astype(np.float32),(0,0),.9),.86)
T=cv2.imread(I+'f02.webp')[40:1140,20:530].copy(); T[:640,488:]=T[4,4]; T[640:,522:]=T[4,4]; out('ena',T,paper(T,9,60,40,[[(290,262),(368,270),(380,300),(391,335),(398,378),(290,400)]],[(0,290,70,700,.45)]),.74)
T=cv2.imread(I+'f03.webp')[28:690,712:962].copy(); out('rino',T,paper(T,7,50,0),.6)
cv2.imwrite(S+'ev/F5.jpg',np.hstack(g))
