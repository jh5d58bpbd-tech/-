# 絵に無い所の柄と、傾いて隠れた顔を、設定画の色と柄から描き起こす: python nuri.py
import cv2,numpy as np
A='/home/user/-/vasuto-tomori/src/art/yoi.webp'; rg=np.random.default_rng(7)
def yoi():
    a=cv2.resize(cv2.imread(A,-1)[430:860,:,:3],None,fx=1.7,fy=1.7,interpolation=cv2.INTER_CUBIC).astype(np.float32); s=.85; W,H=1600,1290
    X=np.arange(W)[None]; Yy=np.arange(H)[:,None]; t=Yy/H
    nz=lambda q:cv2.resize(cv2.GaussianBlur(rg.random((H//q,W//q)).astype(np.float32),(0,0),1.6),(W,H),interpolation=cv2.INTER_CUBIC); g=np.clip((nz(60)-.5)*7+.35+.5*t,0,1)[...,None]; C=(np.array([46,26,30.])*(1-g)+np.array([34,20,84.])*g)*(.86+.5*nz(5)[...,None])
    # 友禅のように、絵の花を一輪ずつ散らす。右と左の端はつながる
    F=[(1062,222,62),(1112,295,58),(1022,455,52),(1022,366,38),(935,516,38),(812,384,36),(712,832,54),(1000,365,60),(1340,430,70),(780,775,46)]; put=[]
    for _ in range(6000):
        x,y=rg.integers(W),rg.integers(-20,H); fx,fy,r=F[rg.integers(len(F))]; k=(.75+.75*rg.random())*(.8+.4*y/H); R=r*s*k
        if any(min(abs(x-a_),W-abs(x-a_))**2+(y-b_)**2<((R+c_)*(.80 if y>H*.45 else 1.05))**2 for a_,b_,c_ in put): continue
        put.append((x,y,R)); n=int(R*2.2)|1; M=cv2.getRotationMatrix2D((fx*s,fy*s),rg.random()*360,k); M[:,2]+=n/2-np.array([fx*s,fy*s]); p=cv2.warpAffine(a,M,(n,n),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); q=np.hypot(*(np.mgrid[:n,:n]-n/2))/R; l=cv2.GaussianBlur(p.max(2),(0,0),1.2); m=np.clip((l-62)/40,0,1)*np.clip((1-q)*4,0,1)
        for yy in range(n):
            Y_=y-n//2+yy
            if 0<=Y_<H: xs=(np.arange(n)+x-n//2)%W; C[Y_,xs]=C[Y_,xs]*(1-m[yy][:,None])+p[yy]*1.12*m[yy][:,None]
    print('花',len(put))
    # 前の合わせ：濃い地の身頃と、金の縁の白い衿先
    def strip(L,Rr,w,h):
        o=np.zeros((h,w,3),np.float32); L=np.array(L,float); Rr=np.array(Rr,float); y0,y1=L[0,0],L[-1,0]; n=int((y1-y0)*s)
        yy=np.arange(h); q=yy%(2*n); q=np.where(q<n,q,2*n-1-q)/s+y0; l=np.interp(q,L[:,0],L[:,1]); r=np.interp(q,Rr[:,0],Rr[:,1]); mx=(l[:,None]+(r-l)[:,None]*np.linspace(0,1,w)[None])*s; my=np.repeat((q*s)[:,None],w,1); return cv2.remap(a,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR)
    fold=1+.16*np.sin(X/W*2*np.pi*11+np.sin(t*3)*.8)*np.clip(t*1.6,0,1)+.05*np.sin(X/W*2*np.pi*27); C*=fold[...,None]
    dark=((X>560)&(X<840+60*t)).astype(np.float32); dark=cv2.GaussianBlur(dark,(0,0),2)[...,None]; C=C*(1-dark)+(C*np.array([.72,.52,.50])+np.array([10,3,2]))*dark
    red=strip([(600,425),(850,420)],[(600,480),(850,525)],54,H); wh=strip([(430,494),(500,494),(600,500),(700,516),(858,538)],[(430,520),(500,540),(600,568),(700,596),(858,640)],118,H)
    for im,x0 in((wh,846),(red,972)):
        for y in range(H): x=int(x0+66*(y/H)**1.4); w=im.shape[1]; C[y,x:x+w]=im[y]*1.08 if w>60 else np.array([34,24,104.])*(.8+.3*np.sin(np.linspace(0,3.14,w)))[:,None]; C[y,x-4:x+4]=C[y,x+w-4:x+w+5]=(72,132,182)
    for x0,x1,y0,y1,X0 in((390,482,345,600,700),(625,742,400,722,600)):
        p=a[int(y0*s):int(y1*s),int(x0*s):int(x1*s)]; h,w=p.shape[:2]; m=(p[...,2]>p[...,0]*1.5)&(p[...,2]>46); m=cv2.GaussianBlur(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9))).astype(np.float32),(0,0),1.5)[...,None]; C[70:70+h,X0:X0+w]=C[70:70+h,X0:X0+w]*(1-m)+p*m*1.1
    e=np.clip((Yy-(H-46))/3,0,1)[...,None]; C=C*(1-e)+np.array([38,28,122])*(.75+.35*np.sin((Yy-(H-46))/46*3.14))[...,None]*e; e=(np.abs(Yy-(H-50))<4).astype(np.float32)[...,None]; C=C*(1-e)+np.array([70,130,178])*e
    cv2.imwrite('sk5.png',C.clip(0,255).astype(np.uint8))
def oboro():
    # 伏し目、細くまっすぐな眉、結んだ口。色は紙の肌と墨だけ。目の印は型の顔の目印に合わせる
    K=10; N=160*K; o=np.zeros((N,N,3),np.float32)+np.array([200,212,220]); P=lambda q:(np.array([(x+80,y+70) for x,y in q])*K*16).astype(np.int32)
    def ink(poly,c,k,b=0,line=0):
        m=np.zeros((N,N),np.uint8); (cv2.polylines(m,[P(poly)],False,255,int(line*K),cv2.LINE_AA,4) if line else cv2.fillPoly(m,[P(poly)],255,cv2.LINE_AA,4)); m=m.astype(np.float32)/255
        if b: m=cv2.GaussianBlur(m,(0,0),b*K)
        o[:]=o*(1-m[...,None]*k)+np.array(c)*m[...,None]*k
    cur=lambda *q:[tuple(((1-t)**3*np.array(q[0])+3*(1-t)**2*t*np.array(q[1])+3*(1-t)*t*t*np.array(q[2])+t**3*np.array(q[3])).tolist()) for t in np.linspace(0,1,24)]
    S=(120,130,140); I=(34,30,30)
    ink([(-45,-40),(45,-40),(45,-24),(0,-30),(-45,-24)],S,.55,5)
    for e in(-1,1):
        F=lambda q:[(x*e,y) for x,y in q]
        ink(F([(30,20),(46,0),(46,60),(16,66),(26,46)]),S,.5,5); ink(F([(5,-8),(11,-4),(9,8),(5,16),(3,4)]),S,.45,2.2)
        up=cur((9,1.6),(13,-3.4),(21,-4.2),(26.5,1.0)); lo=cur((26.5,1.0),(22,4.6),(14,5.0),(9,1.6)); ink(F(cur((8,-1),(13,-8),(23,-8),(29,-1))+cur((29,-1),(23,-3),(13,-3),(8,-1))),S,.6,1.2)
        ink(F(up+lo),(226,230,232),.95,.15); ink(F([(17.6+5*np.sin(a),.6+4.6*np.cos(a)) for a in np.linspace(0,6.28,24) if .6+4.6*np.cos(a)>-2.6]),(92,88,84),1,.2); ink(F([(17.6+2.3*np.sin(a),.6+2.4*np.cos(a)) for a in np.linspace(0,6.28,18)]),I,1,.15); ink(F([(18.8,-.6),(20.2,-.6),(20.2,.8),(18.8,.8)]),(240,242,244),.95,.2)
        ink(F(up[:-1]+[(29.5,.6)]+cur((29.5,.6),(21,-1.8),(13,-1.2),(9,1.6))),I,1,.15); ink(F(cur((26,2.4),(22,5.2),(15,5.6),(11,3.2))),(80,80,84),.8,.2,.5); ink(F(cur((10,-6.2),(16,-8.6),(24,-8.6),(29,-4.6))),(90,90,94),.75,.2,.5)
        ink(F(cur((7,-9.2),(14,-13.2),(24,-15.6),(32,-13.4))+cur((32,-13.4),(24,-13.0),(14,-10.0),(7,-6.8))),I,.95,.3); ink(F(cur((4.5,24),(6,22.6),(8,23.6),(7.5,26))),(110,114,122),.7,.4,.7)
    ink([(-3.4,2),(-1.6,2),(-3.2,20),(-6.6,25)],S,.5,1.1); ink([(-5,26.6),(0,28.6),(5,26.6),(0,30)],(96,100,108),.65,.6)
    ink(cur((-12.5,39.7),(-5,38.6),(5,40.4),(12.5,39.5)),(56,54,58),.95,.2,.9); ink(cur((-9,40.5),(-4,45.4),(4,45.4),(9,40.5)),(140,146,164),.42,.8); ink([(-6,47.5),(6,47.5),(4,50),(-4,50)],S,.55,1.2); ink([(-46,56),(46,56),(46,80),(-46,80)],S,.65,4)
    cv2.imwrite('kao2.png',o.clip(0,255).astype(np.uint8))
def kaoe(out,skin,iris,ink_,eye,brow,mouth,hoho=.3,mabu=.35,mu=(150,150,196),hb=1.):
    # 設定画の顔を、大きな紙に描き直す。形と色は設定画から読み、ぼけた画素は写さない。eye=(内,外,上,下,まぶたの下がり,瞳の横,瞳の縦)
    K=10; N=160*K; o=np.zeros((N,N,3),np.float32)+np.array(skin,float); sh=np.array(skin)*np.array([.70,.74,.86]); P=lambda q:(np.array([(x+80,y+70) for x,y in q])*K*16).astype(np.int32)
    def mask(poly,b=0,line=0):
        m=np.zeros((N,N),np.uint8); (cv2.polylines(m,[P(poly)],False,255,max(1,int(line*K)),cv2.LINE_AA,4) if line else cv2.fillPoly(m,[P(poly)],255,cv2.LINE_AA,4)); m=m.astype(np.float32)/255; return cv2.GaussianBlur(m,(0,0),b*K) if b else m
    def lay(m,c,k): o[:]=o*(1-m[...,None]*k)+np.array(c,float)*m[...,None]*k
    cur=lambda *q:[tuple(((1-t)**3*np.array(q[0])+3*(1-t)**2*t*np.array(q[1])+3*(1-t)*t*t*np.array(q[2])+t**3*np.array(q[3])).tolist()) for t in np.linspace(0,1,40)]; el=lambda x,y,a,b:[(x+a*np.sin(t),y+b*np.cos(t)) for t in np.linspace(0,6.2832,60)]
    lay(mask([(-46,-46),(46,-46),(46,-27),(0,-31),(-46,-27)],4),sh,.55); lay(mask([(-46,58),(46,58),(46,85),(-46,85)],3),sh,.6)
    x0,x1,yt,yb,sag,ra,rb=eye; xm=(x0+x1)/2; ix=xm-.4; iy=(yb-yt)*.5+yt+.4
    for e in(-1,1):
        F=lambda q:[(x*e,y) for x,y in q]
        lay(mask(F([(31*hb,8),(48*hb,2),(48*hb,62),(18,66),(27*hb,44)]),5),sh,.34); lay(mask(F(el(xm+3,yb+11,9,4)),2.6),np.array(mu)*.92,hoho)
        up=cur((x0,1.6),(x0+3.4,yt*1.32+sag),(x1-6,yt*1.36+sag),(x1,.4)); lo=cur((x1,.4),(x1-3,yb*1.3),(x0+4,yb*1.3),(x0,1.6))
        lay(mask(F(cur((x0-1,-1),(x0+4,yt*2.1),(x1-5,yt*2.1),(x1+3,-2))+cur((x1+3,-2),(x1-5,yt),(x0+4,yt),(x0-1,-1))),1.1),np.array(ink_)*.5+sh*.5,mabu)
        W=mask(F(up+lo),.12); lay(W,(236,238,242),1); q=np.zeros_like(o); q0=o.copy()
        # 瞳。上は濃く、下へ明るく。まん中に黒、上に光、下に照り返し
        yy=((np.arange(N)/K-70-(iy-rb))/(2*rb)).clip(0,1)[:,None,None]; A,B=[np.array(c,float) for c in iris]; g=A*(1-yy)+B*yy; m=mask(F(el(ix,iy,ra,rb)),.15)[...,None]*W[...,None]; o[:]=o*(1-m)+g*m
        lay(mask(F(el(ix,iy,ra,rb)),.15,.7)*W,A*.55,.85); lay(mask(F(el(ix,iy-.3,ra*.44,rb*.46)),.35)*W,A*.35,.95); lay(mask(F(el(ix,iy+rb*.56,ra*.6,rb*.24)),.7)*W,np.minimum(B*1.22+14,255),.75)
        lay(mask(F([(x0-2,yt*1.6),(x1+3,yt*1.6),(x1+3,yt*.30+sag*.8),(x0-2,yt*.42+sag*.8)]),.9)*W,np.array(ink_)*.8,.42)
        lay(mask(el(ix*e-ra*.34,iy-rb*.40,ra*.27,rb*.25),.1)*W,(255,253,250),.98); lay(mask(el(ix*e+ra*.36,iy+rb*.36,ra*.13,rb*.12),.1)*W,(250,248,246),.85)
        # まつ毛は、目じりへ向けて太く。下まぶたは、細く途切れる
        th=1.5+.09*(yb-yt); lay(mask(F(up+[(x1+2.6,-1.6)]+[(x+.5*(i/39),y-th*(.35+.65*np.sin(min(1,.25+(1-i/39)*1.0)*1.57)) if 0 else y-th*(.45+.55*(1-i/39))) for i,(x,y) in enumerate(up[::-1])]),.12),ink_,.97)
        lay(mask(F(cur((x1-.4,1),(x1-3,yb*1.28),(xm+2,yb*1.42),(xm-1,yb*1.12))),.15,.5),ink_,.62); lay(mask(F(cur((x0+1,yt*1.55+sag),(x0+5,yt*2.0+sag),(x1-5,yt*2.05+sag),(x1+1,yt*.95+sag))),.18,.42),np.array(ink_)*.6+sh*.4,.7)
        bx,by=zip(*brow); lay(mask(F(cur(*brow)+[(x,y+(1.9 if i<26 else 1.9*(39-i)/13)*min(1,.5+i/14)) for i,(x,y) in list(enumerate(cur(*brow)))[::-1]]),.22),ink_,.9)
        lay(mask(F([(2.4,24.6),(4.6,24.0),(4.2,25.6)]),.35),sh*.72,.6)
    lay(mask([(-4.5,27.2),(0,29),(4.5,27.2),(0,30.4)],.8),sh,.7); lay(mask(el(.6,21.6,1.7,2.2),.7),np.minimum(np.array(skin)*1.12+10,255),.8)
    w,my,cv_,lip=mouth; lay(mask(cur((-w*.8,my+.6),(-w*.4,my+4.4),(w*.4,my+4.4),(w*.8,my+.6)),.7),mu,lip); lay(mask(cur((-w*.72,my),(-w*.3,my-2.4),(w*.3,my-2.4),(w*.72,my)),.6),np.array(mu)*.9,lip*.7); lay(mask(cur((-w,my-cv_),(-w*.4,my+cv_*.6),(w*.4,my+cv_*.6),(w,my-cv_)),.16,.75),np.array(ink_)*.45+np.array(mu)*.42,.92); lay(mask([(-5,my+7),(5,my+7),(3,my+9),(-3,my+9)],1.2),sh,.5)
    cv2.imwrite(out,o.clip(0,255).astype(np.uint8))
def yonin():
    # 目の中心、幅、高さ、口、あごは、設定画の前の顔から測った値（hakaru/kao2.py）
    kaoe('kao1.png',(178,196,226),((40,34,62),(84,86,140)),(38,26,42),(13.6,37.4,-2.2,4.6,1.5,5.6,6.0),[(9,-11.6),(17,-14.4),(29,-15.6),(39,-11.6)],(8.8,39.4,.7,.6),.42,.55,(134,138,196),1.2)
    kaoe('kao6.png',(190,206,230),((50,48,54),(104,122,142)),(44,32,32),(9,28.5,-4.0,4.0,.5,4.7,5.0),[(6,-8.2),(13,-11.2),(23,-13.6),(32,-11.6)],(9.4,39.6,.0,.16),.12,.42,(150,160,200))
    kaoe('kao7.png',(204,218,242),((98,78,76),(196,180,172)),(78,56,62),(18.6,46.6,-11,9,.2,8.4,10.4),[(14,-24),(23,-27),(35,-26.6),(47,-21)],(6.6,40.5,.4,.3),.34,.34,(150,156,222),1.3)
    kaoe('kao8.png',(200,214,240),((128,62,60),(232,184,190)),(66,44,46),(20,51,-13.6,11.2,.2,10,12.6),[(15,-30),(25,-33.4),(39,-33),(52,-27)],(10.4,44.4,1.7,.26),.36,.30,(146,152,220),1.45)
if __name__=='__main__': yoi(); oboro(); yonin()
