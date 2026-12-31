# 設定画の顔そのものを、前髪の下までつないで一枚にする: python kao.py 番号 → ../t4/kao番号.png (1600×1600、1単位=10画素、目の高さの中心が(80,70))
import cv2,numpy as np,sys
k=sys.argv[1]; a=cv2.imread(f'I{k}_f.png'); m=np.load(f'm{k}_f.npy')
C={'8':dict(cx=501,eye=129,eyes=[(465,127.5,19,15.5),(542,126.5,19,15.5)],keep=[(502,146,9,7),(503,173.5,16,4)],face=[(436,60),(570,60),(572,120),(568,150),(560,170),(545,184),(520,197),(503,202),(487,197),(462,184),(447,168),(440,150),(436,120)],brow=[[(458,99.5),(470,96.5),(486,94)],[(520,92),(532,95),(545,99)]],bc=(58,44,46),ago=[(420,140),(440,157),(447,166),(455,177),(472,190),(488,198),(502,203.5),(514,199),(527,193),(545,180),(551,166),(558,157),(580,140)],kubi=[(478,200),(502,206),(524,197),(526,240),(480,240)])}[k]
R=10; X0,Y0=C['cx']-80,C['eye']-70; M=np.float32([[R/4,0,-X0*R],[0,R/4,-(Y0+40)*R]]); w=lambda im,f=cv2.INTER_CUBIC:cv2.warpAffine(im,M,(1600,1600),flags=f,borderMode=cv2.BORDER_REPLICATE)
g=w(a); M_=np.zeros(a.shape[:2],np.uint8); M_[:len(m)]=m*255; hm=w(M_,cv2.INTER_LINEAR)>90; P=lambda q:((np.array(q,float)-[X0,Y0])*R).astype(np.int32)
face=cv2.fillPoly(np.zeros((1600,1600),np.uint8),[P(C['face'])],1); face=cv2.erode(face,np.ones((25,25)))>0; I=g.astype(int); skin=face&(I[...,2]>I[...,0]+18)&(I.max(2)>165)&~(cv2.dilate(hm.astype(np.uint8),np.ones((41,41)))>0); keep=np.zeros((1600,1600),np.uint8)
for x,y,rx,ry in C['eyes']+C['keep']: c=P((x,y)); cv2.ellipse(keep,(int(c[0]),int(c[1])),(int(rx*R),int(ry*R)),0,0,360,1,-1)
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
    for i,(x,y) in enumerate(q_): e=min(t[i],1-t[i]); c=P((x,y)); cv2.circle(L,(int(c[0]),int(c[1])),int(3+8*min(1,e*4)),255,-1,cv2.LINE_AA)
    l=cv2.GaussianBlur(L,(0,0),2.5)[...,None]/255.*.85; f=f*(1-l)+np.array(C['bc'])*l

# あごの線から下は、絵の首の影につなぐ
yy,xx=np.mgrid[0:1600,0:1600].astype(np.float32); xx=xx/R+X0; yy=yy/R+Y0; ag=np.array(C['ago'],float); jy=np.interp(xx,ag[:,0],ag[:,1]); kb=(cv2.fillPoly(np.zeros((1600,1600),np.uint8),[P(C['kubi'])],1)>0)&(I[...,2]>I[...,0]+15)&(I.max(2)>95)&~(cv2.dilate(hm.astype(np.uint8),np.ones((25,25)))>0); w4=cv2.resize(kb.astype(np.float32),(200,200),interpolation=cv2.INTER_AREA)[...,None]; q4=cv2.resize(g,(200,200),interpolation=cv2.INTER_AREA).astype(np.float32); o=None
for sg in(60,25,10,4): d=cv2.GaussianBlur(w4,(0,0),sg)[...,None]; b=cv2.GaussianBlur(q4*w4,(0,0),sg)/(d+1e-5); t=np.clip(d*3,0,1); o=b if o is None else o*(1-t)+b*t
nk=cv2.resize(o,(1600,1600),interpolation=cv2.INTER_CUBIC); e=cv2.GaussianBlur(kb.astype(np.float32),(0,0),9)[...,None]; e=np.clip(e*2-1,0,1); nk=nk*(1-e)+g*e; d=yy-jy; t=np.clip(d/.7+.5,0,1)[...,None]; f=f*(1-t)+nk*t; l=(np.exp(-(d/.75)**2)*np.clip((44-np.abs(xx-502))/14,0,1)*.7)[...,None]; f=f*(1-l)+np.array([58,52,88.])*l
f=f.clip(0,255).astype(np.uint8); cv2.imwrite(f'../t4/kao{k}.png',f); cv2.imwrite('../ev/k1.jpg',cv2.resize(np.hstack([g,f]),None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA))
