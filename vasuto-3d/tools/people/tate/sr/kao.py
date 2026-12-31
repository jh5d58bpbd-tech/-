# 設定画の顔そのものを、前髪の下までつないで一枚にする: python kao.py 番号 → ../t4/kao番号.png (1600×1600、1単位=10画素、目の高さの中心が(80,70))
import cv2,numpy as np,sys
k=sys.argv[1]; a=cv2.imread(f'I{k}_f.png'); m=np.load(f'm{k}_f.npy')
_t=lambda *q:[(508+(x-508)*.867,123.5+(y-115)*.867) for x,y in q]
C={'3':dict(mayu=1.5,cx=504,eye=123,mx=508,hada=125,hitomi=[(527,121.8,5.6,5)],hitoiro=(120,148),utsusu=(527,121.8,15.5,11,477.7,4),kin=[_t((546,117),(539,123),(532,127),(536,136),(532.5,146),(537,156)),_t((539,123),(529,121)),_t((536,136),(543,143))],eyes=[(477.7,126.1,14,8.5),(527,121.8,14.5,8.5)],keep=[(504.5,150,11,8),(502.8,134,4,7),(507,166,15,8)],face=_t((492,60),(522,64),(543,95),(550,115),(546,140),(538,160),(508,181),(480,163),(463,140),(460,120),(470,104)),brow=[_t((463,104.5),(472,101.5),(482,104),(490,111)),_t((514,108),(524,99.5),(544,94))],bc=(24,26,22),ago=_t((440,118),(461,130),(466,145),(480,163),(508,182),(538,161),(546,142),(550,118),(575,105)),kubi=_t((486,172),(508,184),(538,166),(538,178),(508,200),(490,195))),
 '8':dict(cx=501,eye=129,eyes=[(465,127.5,19,15.5),(542,126.5,19,15.5)],keep=[(502,146,9,7),(503,173.5,16,4)],face=[(436,60),(570,60),(572,120),(568,150),(560,170),(545,184),(520,197),(503,202),(487,197),(462,184),(447,168),(440,150),(436,120)],brow=[[(458,99.5),(470,96.5),(486,94)],[(520,92),(532,95),(545,99)]],bc=(58,44,46),ago=[(420,140),(440,157),(447,166),(455,177),(472,190),(488,198),(502,203.5),(514,199),(527,193),(545,180),(551,166),(558,157),(580,140)],kubi=[(478,200),(502,206),(524,197),(526,240),(480,240)]),
 '7':dict(cx=512,eye=116,mx=513,erie=[(492,172),(513,182),(537,171),(538,230),(488,230)],kuchi=[(505.5,157.6),(509,156.6),(513,156.2),(517,156.6),(520.5,157.6)],nuki=[[(455,119),(463,115),(472,108.5),(480,106),(487,106),(494,109.5),(498,116),(506,122),(530,104),(530,88),(455,88)]],eyes=[(482,115,19,13),(540,114,19,13)],keep=[(513,138,9,10),(512,157,12,5)],face=[(470,70),(560,70),(562,105),(560,125),(556,143),(545,158),(530,169),(513,178),(495,168),(480,157),(470,143),(465,128),(464,105)],brow=[[(468,97),(481,93.5),(495,94)],[(529,94),(543,93.5),(556,97.5)]],bc=(66,44,44),ago=[(440,118),(460,130),(470,146),(480,158),(493,169),(513,179.5),(532,169),(546,158),(555,146),(562,130),(590,113)],kubi=[(492,172),(513,182),(537,171),(537,184),(512,198),(492,184)]),
 '6':dict(cx=500,eye=101,mx=500,moto=[(499,124,8,11)],hitomi=[(520.5,103,5.6,5.2)],utsusu=(520,102,17,11,475.5),erie=[(476,160),(500,170),(525,160),(530,210),(470,210)],nuki=[[(450,96.5),(460.5,96.5),(483.5,98.5),(492.5,98),(492.5,80),(450,80)],[(503,98),(512,98.5),(535,96.5),(545,96),(545,80),(503,80)]],eyes=[(475.5,102,14.5,8),(520,102,14.5,8)],keep=[(499,126,6,8),(498,141,14,6)],face=[(466,70),(538,70),(537,118),(530,135),(517,148),(500,157),(485,150),(470,135),(463,118),(463,90)],brow=[[(465,95),(475,91.5),(488,94.5)],[(507,94.8),(519,92),(535,92)]],bc=(38,30,28),ago=[(440,110),(462,118),(470,136),(484,149),(500,158.5),(516,149),(530,136),(538,118),(560,107)],kubi=[(478,148),(500,160),(524,146),(524,158),(500,168),(478,158)])}[k]
R=10; X0,Y0=C['cx']-80,C['eye']-70; M=np.float32([[R/4,0,-X0*R],[0,R/4,-(Y0+40)*R]]); w=lambda im,f=cv2.INTER_CUBIC:cv2.warpAffine(im,M,(1600,1600),flags=f,borderMode=cv2.BORDER_REPLICATE)
g=w(a)
for x,y,rx,ry in C.get('moto',[]): # 拡大で化けた所を、元の絵へもどす
    o_=cv2.warpAffine(cv2.imread(f'../t4/c{k}_f.png'),np.float32([[R,0,-X0*R],[0,R,-Y0*R]]),(1600,1600),flags=cv2.INTER_CUBIC); e_=np.zeros((1600,1600),np.float32); cv2.ellipse(e_,(int((x-X0)*R),int((y-Y0)*R)),(int(rx*R),int(ry*R)),0,0,360,1,-1); e_=cv2.GaussianBlur(e_,(0,0),14)[...,None]; g=(g*(1-e_)+o_*e_).astype(np.uint8)
for x,y,rx,ry in C.get('hitomi',[]): # ひとみの色を、大きな絵と同じ青みの灰へ
    e_=np.zeros((1600,1600),np.float32); cv2.ellipse(e_,(int((x-X0)*R),int((y-Y0)*R)),(int(rx*R),int(ry*R)),0,0,360,1,-1); e_=cv2.GaussianBlur(e_,(0,0),5); L_=cv2.cvtColor(g,cv2.COLOR_BGR2LAB).astype(np.float32); q_=e_*np.clip((190-L_[...,0])/50,0,1); L_[...,1]+=(C.get('hitoiro',(126,121))[0]-L_[...,1])*q_; L_[...,2]+=(C.get('hitoiro',(126,121))[1]-L_[...,2])*q_; g=cv2.cvtColor(L_.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
if 'utsusu' in C: # 前髪で崩れた目は、同じ絵のもう片方の目を裏返して使う
    x,y,rx,ry,x2,*dy=C['utsusu']; dy=(dy or [0])[0]; ax=(x+x2)/2; m_=cv2.warpAffine(g,np.float32([[-1,0,2*(ax-X0)*R],[0,1,dy*R]]),(1600,1600),borderMode=cv2.BORDER_REPLICATE); e_=np.zeros((1600,1600),np.float32); cv2.ellipse(e_,(int((x2-X0)*R),int((y+dy-Y0)*R)),(int(rx*R),int(ry*R)),0,0,360,1,-1); e_=cv2.GaussianBlur(e_,(0,0),5)[...,None]; g=(g*(1-e_)+m_*e_).astype(np.uint8)
M_=np.zeros(a.shape[:2],np.uint8); M_[:len(m)]=m*255; hm=w(M_,cv2.INTER_LINEAR)>90; P=lambda q:((np.array(q,float)-[X0,Y0])*R).astype(np.int32)
face=cv2.fillPoly(np.zeros((1600,1600),np.uint8),[P(C['face'])],1); face=cv2.erode(face,np.ones((25,25)))>0; I=g.astype(int); skin=face&(I[...,2]>I[...,0]+18)&(I.max(2)>C.get('hada',165))&~(cv2.dilate(hm.astype(np.uint8),np.ones((41,41)))>0); keep=np.zeros((1600,1600),np.uint8)
for x,y,rx,ry in C['eyes']+C['keep']: c=P((x,y)); cv2.ellipse(keep,(int(c[0]),int(c[1])),(int(rx*R),int(ry*R)),0,0,360,1,-1)
for q_ in C.get('nuki',[]): z=cv2.fillPoly(np.zeros((1600,1600),np.uint8),[P(q_)],1)>0; keep[z]=0; skin&=~z
eye=np.zeros((1600,1600),np.uint8)
for x,y,rx,ry in C['eyes']: c=P((x,y)); cv2.ellipse(eye,(int(c[0]),int(c[1])),(int((rx+3)*R),int((ry+3)*R)),0,0,360,1,-1)
s=skin&(eye==0); lo=np.zeros((1600,1600,3),np.float32); W=np.zeros((1600,1600,1),np.float32); q=cv2.resize(g,(400,400),interpolation=cv2.INTER_AREA).astype(np.float32); sq=cv2.resize(s.astype(np.float32),(400,400),interpolation=cv2.INTER_AREA)[...,None]; sq=(sq>.98).astype(np.float32); print('肌',sq.mean())
o=None
for sg in(120,50,22,10,5): # 広いぼかしから細かいぼかしへ。見えている所ほど、元の絵にする
    n=cv2.GaussianBlur(q*sq,(0,0),sg); d=cv2.GaussianBlur(sq,(0,0),sg)[...,None]; b=n/(d+1e-5); t=np.clip(d*3,0,1); o=b if o is None else o*(1-t)+b*t
base=cv2.resize(o,(1600,1600),interpolation=cv2.INTER_CUBIC); ed=cv2.GaussianBlur((s|(keep>0)).astype(np.float32),(0,0),9)[...,None]; ed=np.clip(ed*2-1,0,1)
kp=cv2.GaussianBlur(keep.astype(np.float32),(0,0),12)[...,None]; kp=np.clip(kp*1.6-.3,0,1); al=np.maximum(ed,kp); f=base*(1-al)+g*al
for j,b in enumerate(C['brow']): # 眉の、髪に隠れた所をつなぐ
    p=np.array(b,float); t=np.linspace(0,1,60); q_=np.stack([np.interp(t,np.linspace(0,1,len(p)),p[:,i]) for i in(0,1)],1); L=np.zeros((1600,1600),np.uint8)
    for i,(x,y) in enumerate(q_): e=min(t[i],1-t[i]); c=P((x,y)); cv2.circle(L,(int(c[0]),int(c[1])),int((3+8*min(1,e*4))*C.get('mayu',1)),255,-1,cv2.LINE_AA)
    l=cv2.GaussianBlur(L,(0,0),2.5)[...,None]/255.*.85; f=f*(1-l)+np.array(C['bc'])*l

if 'kuchi' in C: # 拡大で赤く化けた口を、元の絵の色と場所の線へもどす
    q_=np.array(C['kuchi'],float); x,y=q_.mean(0); e_=np.zeros((1600,1600),np.float32); c=P((x,y)); cv2.ellipse(e_,(int(c[0]),int(c[1])),(105,42),0,0,360,1,-1); e_=cv2.GaussianBlur(e_,(0,0),10)[...,None]; f=f*(1-e_)+base*e_; t=np.linspace(0,1,120); u=np.linspace(0,1,len(q_)); L=np.zeros((1600,1600),np.uint8)
    for t_ in t: e=min(t_,1-t_); c=P([np.interp(t_,u,q_[:,i]) for i in(0,1)]); cv2.circle(L,(int(c[0]),int(c[1])),int(2+3*(1-min(1,e*3.2))*min(1,e*18)),int(255*(.62+.38*(1-min(1,e*2.6)))),-1,cv2.LINE_AA)
    l=cv2.GaussianBlur(L,(0,0),2.2)[...,None]/255.*.85; f=f*(1-l)+np.array([84,74,132])*l
for b in C.get('kin',[]): # ほおの金のひび（大きな絵のとおり）
    p=np.array(b,float); t=np.linspace(0,1,90); q_=np.stack([np.interp(t,np.linspace(0,1,len(p)),p[:,i]) for i in(0,1)],1); L=np.zeros((1600,1600),np.uint8)
    for i,z in enumerate(q_): c=P(z); cv2.circle(L,(int(c[0]),int(c[1])),int(2+2.8*np.sin(np.pi*min(1,t[i]*.8+.15))),255,-1,cv2.LINE_AA)
    sh=cv2.GaussianBlur(L,(0,0),6)[...,None]/255.*.45; f=f*(1-sh)+np.array([40,70,120])*sh; l=cv2.GaussianBlur(L,(0,0),1.6)[...,None]/255.*.95; f=f*(1-l)+np.array([84,196,250])*l
# あごの線から下は、絵の首の影につなぐ
yy,xx=np.mgrid[0:1600,0:1600].astype(np.float32); xx=xx/R+X0; yy=yy/R+Y0; ag=np.array(C['ago'],float); jy=np.interp(xx,ag[:,0],ag[:,1]); kb=(cv2.fillPoly(np.zeros((1600,1600),np.uint8),[P(C['kubi'])],1)>0)&(I[...,2]>I[...,0]+15)&(I.max(2)>95)&~(cv2.dilate(hm.astype(np.uint8),np.ones((25,25)))>0); w4=cv2.resize(kb.astype(np.float32),(200,200),interpolation=cv2.INTER_AREA)[...,None]; q4=cv2.resize(g,(200,200),interpolation=cv2.INTER_AREA).astype(np.float32); o=None
for sg in(60,25,10,4): d=cv2.GaussianBlur(w4,(0,0),sg)[...,None]; b=cv2.GaussianBlur(q4*w4,(0,0),sg)/(d+1e-5); t=np.clip(d*3,0,1); o=b if o is None else o*(1-t)+b*t
nk=cv2.resize(o,(1600,1600),interpolation=cv2.INTER_CUBIC); e=cv2.GaussianBlur(kb.astype(np.float32),(0,0),9)[...,None]; e=np.clip(e*2-1,0,1); nk=nk*(1-e)+g*e
if 'erie' in C: e=cv2.GaussianBlur(cv2.fillPoly(np.zeros((1600,1600),np.uint8),[P(C['erie'])],1).astype(np.float32),(0,0),6)[...,None]; nk=nk*(1-e)+g*e # えりの重なりは絵のまま
d=yy-jy; t=np.clip(d/.7+.5,0,1)[...,None]; f=f*(1-t)+nk*t; l=(np.exp(-(d/.75)**2)*np.clip((44-np.abs(xx-C.get('mx',502)))/14,0,1)*.7)[...,None]; f=f*(1-l)+np.array([58,52,88.])*l
f=f.clip(0,255).astype(np.uint8); cv2.imwrite(f'../t4/kao{k}.png',f); cv2.imwrite('../ev/k1.jpg',cv2.resize(np.hstack([g,f]),None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA))
