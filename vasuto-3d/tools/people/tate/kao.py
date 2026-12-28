# 会話の立ち姿。設定画から切り抜く（描き足しはしない）
import cv2,numpy as np
from dai import bg,S
O='/home/user/-/vasuto-tomori/src/art/'
def out(n,im,a,cut):
    a=a.astype(np.float32); ys=np.where(a.max(1)>.2)[0]; b=int(ys[0]+(ys[-1]-ys[0])*cut); im=im[ys[0]:b].astype(np.float32); a=a[ys[0]:b]; xs=np.where(a.max(0)>.2)[0]; im=im[:,xs[0]:xs[-1]+1]; a=a[:,xs[0]:xs[-1]+1,None]; h=860; sz=(int(im.shape[1]*h/im.shape[0]),h); p=cv2.resize(im*a,sz,interpolation=cv2.INTER_CUBIC if h>im.shape[0] else cv2.INTER_AREA); A=cv2.resize(a,sz,interpolation=cv2.INTER_LINEAR if h>im.shape[0] else cv2.INTER_AREA)[...,None]; r=np.clip(np.dstack([p/np.maximum(A,.02),A*255]),0,255).astype(np.uint8); cv2.imwrite(O+n+'.webp',r,[cv2.IMWRITE_WEBP_QUALITY,84]); g=(r[...,:3]*(r[...,3:]/255.)+np.array([70,45,60])*(1-r[...,3:]/255.)).astype(np.uint8); return g
def soft(im,m,lo,hi):
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32); p=np.median(lab[:12].reshape(-1,3),0); d=np.linalg.norm((lab-p)*[.8,1.3,1.3],axis=2); s=np.clip((d-lo)/(hi-lo),0,1); near=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)<11; return np.where(m,np.where(near,s,1),0)
g=[]
T=cv2.imread(S+'ev/T1.png')[:,:425]; m=bg(T); m[:, :14]=0; 
sw=np.zeros(m.shape,np.uint8); cv2.fillPoly(sw,[np.array([(0,520),(48,520),(58,700),(60,1345),(0,1345)])],1); g.append(out('ame',T,soft(T,m,12,34),.6))
T=cv2.imread(S+'zip_3ff/f02.webp')[0:775,0:560]; g.append(out('tsuki',T,cv2.GaussianBlur(bg(T).astype(np.float32),(0,0),.7),.66))
def gc(im,fg,bd,it=6,no=()):
    M=np.full(im.shape[:2],cv2.GC_BGD,np.uint8); cv2.fillPoly(M,[np.array(bd,np.int32)],int(cv2.GC_PR_BGD)); 
    for f in fg: cv2.fillPoly(M,[np.array(f,np.int32)],int(cv2.GC_PR_FGD)); 
    for f in no: cv2.fillPoly(M,[np.array(f,np.int32)],0)
    F=cv2.erode((M==3).astype(np.uint8),np.ones((25,25))); M[F>0]=cv2.GC_FGD; cv2.grabCut(im,M,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK); a=((M==1)|(M==3)).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(a); a=(l==1+st[1:,4].argmax()).astype(np.uint8); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((3,3))); return cv2.GaussianBlur(a.astype(np.float32),(0,0),1)
T=cv2.imread(S+'zip_3ff/f03.webp')[30:860,0:480]; a=gc(T,[[(200,50),(250,20),(300,30),(310,90),(370,170),(340,140),(362,170),(362,235),(400,300),(450,500),(420,560),(330,520),(180,520),(20,540),(30,400),(150,330),(200,220),(180,140),(195,80)]],[(150,0),(330,0),(400,170),(480,500),(480,640),(0,640),(0,360),(140,300),(165,120)]); g.append(out('mori',T,a,.66))
T=cv2.imread(S+'zip_3ff/f04.webp')[0:1000,0:700]; a=gc(T,[[(290,100),(350,50),(430,50),(460,130),(440,230),(520,240),(570,400),(560,480),(590,650),(540,690),(560,800),(420,860),(300,860),(200,820),(20,860),(150,690),(230,590),(290,500),(290,430),(30,540),(280,400),(100,400),(60,330),(150,310),(290,280),(330,220)]],[(180,60),(360,20),(480,40),(480,190),(560,230),(620,400),(610,640),(660,740),(700,1000),(0,1000),(0,560),(20,460),(20,300),(200,290),(240,190)],no=[[(60,420),(130,385),(190,362),(265,372),(292,392),(240,418),(180,428),(100,450),(40,470)],[(556,300),(700,300),(700,345),(562,345)],[(200,225),(262,250),(300,238),(296,262),(200,292),(120,296)],[(470,455),(520,475),(528,540),(500,520),(478,490)]]); g.append(out('nami',T,a,.66))
K=cv2.imread(S+'ev/K.jpg')[:,:702]; K0=K.copy()
a=gc(K,[[(265,60),(310,22),(370,25),(420,55),(470,90),(500,200),(420,240),(420,260),(490,290),(520,400),(585,480),(585,570),(700,660),(700,800),(560,740),(700,820),(0,820),(0,560),(60,350),(180,320),(290,280),(330,240),(270,200),(245,140)]],[(225,60),(320,10),(400,15),(520,60),(530,260),(520,300),(600,460),(610,570),(702,630),(702,820),(0,820),(0,480),(40,340),(50,250),(110,250),(170,310),(260,290),(230,150)]); 
def cl(poly,dx,dy):
    global K,a
    m=np.zeros(K.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(poly,np.int32)],255); f=cv2.GaussianBlur(m,(0,0),1.6)[...,None]/255.; M=np.float32([[1,0,-dx],[0,1,-dy]]); K=(K*(1-f)+cv2.warpAffine(K,M,(K.shape[1],K.shape[0]),borderMode=cv2.BORDER_REFLECT)*f).astype(np.uint8)
hm=np.zeros(a.shape,np.uint8); cv2.fillPoly(hm,[np.array([(50,262),(92,262),(150,322),(110,345),(50,300)],np.int32)],1); a=a*(1-cv2.GaussianBlur(hm.astype(np.float32),(0,0),1.5))
cl([(268,470),(330,508),(480,612),(600,690),(702,765),(702,820),(660,820),(620,796),(500,718),(385,634),(320,580),(285,548),(250,505)],40,-68)
cl([(100,300),(150,318),(196,372),(180,415),(110,345)],-34,44); cl([(200,440),(236,420),(282,425),(288,470),(250,508),(205,495)],-6,84)
a[804:]=0; a[:,690:]=0; g.append(out('yoi',K,a,1))
cv2.imwrite(S+'ev/F.jpg',np.hstack([x[:860] for x in g]))
