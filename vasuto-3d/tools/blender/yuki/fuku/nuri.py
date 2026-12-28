# 上着の柄を、設定画の線どおりに大きな画面へ描き起こす（色 c_*.png、凹凸 h_*.png）。座標は katachi.py と同じ
import cv2,numpy as np; K=4; X0,Y0,Wd,Hd=640,320,820,950
hx=lambda s: np.array([int(s[i:i+2],16) for i in(4,2,0)],np.float32)/255
IND,TEAL,NAVY,ORG,LINE,LTH=[hx(a) for a in('3a4568','0f4a62','1c233d','bf4a35','7684ac','5c362f')]
rg=np.random.default_rng(4)
class G:
    def __init__(s,x0,w,base): s.x0,s.w=x0,w; s.c=np.ones((Hd*K,w*K,3),np.float32)*base; s.h=np.full((Hd*K,w*K),.5,np.float32); s.r=np.full((Hd*K,w*K),.5,np.float32)
    def p(s,P): return np.round((np.array(P,float)-[s.x0,Y0])*K*16).astype(np.int32)
    def mask(s,P,w=None,b=.6,smooth=True):
        P=np.array(P,float)
        if w is not None and smooth and len(P)>2: t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; from scipy.interpolate import PchipInterpolator as I; q=np.linspace(0,t[-1],120); P=np.stack([I(t,P[:,k])(q) for k in(0,1)],1)
        if w is not None and w>8 and len(P)>1: t=np.gradient(P,axis=0); n=np.stack([-t[:,1],t[:,0]],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; P,w=np.vstack([P+n*w/2,(P-n*w/2)[::-1]]),None
        m=np.zeros(s.h.shape,np.uint8); (cv2.fillPoly(m,[s.p(P)],255,cv2.LINE_AA,4) if w is None else cv2.polylines(m,[s.p(P)],False,255,max(1,int(round(w*K))),cv2.LINE_AA,4)); return cv2.GaussianBlur(m,(0,0),b).astype(np.float32)/255
    def mix(s,m,c,a=1.): m=(m*a)[...,None]; s.c=s.c*(1-m)+c*m
    def fill(s,P,c): s.mix(s.mask(P),c)
    def seam(s,P,edge=LINE,st=True,a=.55): # 縫い目：細い溝、わきの明るい縁、点の糸目
        s.h-=.34*s.mask(P,1.6,1.6); s.mix(s.mask(P,1.3),NAVY*.55,.9); P=np.array(P,float)
        for o in(3.2,):
            t=np.gradient(P,axis=0); n=np.stack([-t[:,1],t[:,0]],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; s.mix(s.mask(P+n*2.0,1.2,1.2),edge,a)
            if st:
                Q=P+n*6; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; m=np.zeros(s.h.shape,np.uint8)
                for d in np.arange(2,L[-1]-3,5.2): e=np.stack([np.interp([d,d+3.1],L,Q[:,k]) for k in(0,1)],1); cv2.polylines(m,[s.p(e)],False,255,3,cv2.LINE_AA,4)
                m=cv2.GaussianBlur(m,(0,0),.7)/255.; s.mix(m,edge,.75); s.h+=.10*m
    def strap(s,P,w,c,edge=None): # 重ねた帯
        m=s.mask(P,w,1.2); s.mix(m,c); s.h+=.42*m; e=np.clip(s.mask(P,w,.8)-s.mask(P,w-2.4,.8),0,1); s.mix(e,c*.55 if edge is None else edge,.8)
    def zip(s,P,w=5): # ファスナー
        s.strap(P,w+7,NAVY*.8); P=np.array(P,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; m=np.zeros(s.h.shape,np.uint8); t=np.gradient(P,axis=0).mean(0); t/=np.linalg.norm(t); n=np.array([-t[1],t[0]])
        for i,d in enumerate(np.arange(0,L[-1],1.9)): c_=np.array([np.interp(d,L,P[:,k]) for k in(0,1)]); sg=1 if i%2 else -1; cv2.line(m,*[tuple(int(v) for v in s.p([c_+n*o])[0]) for o in(-sg*w*.12,sg*w*.55)],255,4,cv2.LINE_AA,4)
        m=cv2.GaussianBlur(m,(0,0),.6)/255.; s.mix(m,hx('a9adb8')); s.h+=.25*m; s.r=s.r*(1-m)+.25*m
    def out(s,n):
        f=lambda sg: cv2.resize(cv2.GaussianBlur(rg.normal(0,1,(s.h.shape[0]//4,s.h.shape[1]//4)).astype(np.float32),(0,0),sg)*sg*3.5,s.h.shape[::-1],interpolation=cv2.INTER_LINEAR)
        wear=f(28)*.05+f(7)*.035+cv2.GaussianBlur(rg.normal(0,1,s.h.shape).astype(np.float32),(0,0),1.1)*.05; c=s.c*(1+wear[...,None]); grain=cv2.GaussianBlur(rg.normal(0,1,s.h.shape).astype(np.float32),(0,0),1.5)*.10
        cv2.imwrite(f'c_{n}.png',(c.clip(0,1)*255).astype(np.uint8)); cv2.imwrite(f'h_{n}.png',((s.h).clip(0,1)*255).astype(np.uint8)); cv2.imwrite(f'r_{n}.png',((s.r+wear*.6).clip(0,1)*255).astype(np.uint8))
A=lambda *P: [(x+560,y+250) for x,y in P]
# ---- 前
f=G(X0,Wd,IND*.92)
zp=A((436,196),(428,300),(414,440),(405,560),(398,700),(392,868)); a=A((372,196),(371,300),(362,440),(353,560),(347,700),(341,915)); b=A((492,196),(486,300),(476,440),(462,600),(451,740),(444,915)); c=A((545,300),(527,440),(497,560),(488,630),(505,700),(538,790),(560,860),(578,915)); d=A((318,300),(322,440),(318,560),(300,640),(262,760),(222,850),(205,915))
f.fill(a+d[::-1],TEAL*.92); f.fill(A((371,196),(371,300),(362,440),(353,560),(330,600),(318,560),(322,440),(318,300),(322,196)),IND*.72); f.fill(b+c[::-1],TEAL); f.fill(A((486,300),(476,440),(462,600),(488,630),(497,560),(527,440),(545,300)),IND*.95)
f.fill(A((520,150),(560,240),(556,330),(600,360),(700,360),(700,150)),TEAL*1.05); f.fill(A((330,150),(318,240),(320,330),(290,360),(200,360),(200,150)),TEAL*.85)
f.fill(A((362,440),(353,560),(347,700),(341,915),(392,915),(405,560),(414,440)),IND*.86)
f.fill(A((545,300),(520,150),(486,150),(486,300)),IND*.95)
for P in(a,b,A((556,200),(545,300),(527,440),(497,560),(488,630),(505,700),(538,790),(560,860),(578,915)),A((316,220),(318,300),(322,440),(318,560),(300,640),(262,760),(222,850),(205,915))): f.seam(P)
f.seam(A((410,300),(396,440),(386,560),(379,700),(372,870)),a=.4,st=False); f.seam(A((452,300),(440,440),(428,560),(418,700),(412,870)),a=.4,st=False)
f.zip(zp); q=f.mask(A((386,862),(399,862),(398,882),(387,882)),None,.8); f.mix(q,hx('b9bcc6')); f.h+=.4*q; f.r-=.25*q
# 胸の切り替えと斜めのポケット口
for P in(A((536,555),(570,530),(604,498)),A((330,555),(318,535),(300,510))): f.strap(P,13,hx('55503f')); f.seam(P,hx('a89a72'),st=False)
f.seam(A((556,330),(585,352),(660,358),(720,350))); f.seam(A((604,500),(612,600),(640,700),(655,800),(662,915))); f.seam(A((300,505),(292,600),(262,690),(236,770)),st=False)
f.seam(A((612,770),(618,846),(640,860),(690,862)),ORG*.8)
# 橙のポケット口
f.strap(A((548,626),(570,690),(602,776)),25,ORG*.95,ORG*.5); f.seam(A((552,632),(574,692),(603,768)),hx('e88a6a'),a=.6)
f.strap(A((608,790),(616,850),(622,915)),15,ORG*.85)
f.strap(A((312,628),(282,700),(246,790)),24,hx('86505a'),ORG); f.seam(A((312,634),(282,702),(250,782)),ORG,a=.7)
f.seam([(700,1144),(900,1142),(1010,1143),(1150,1145),(1330,1147)]); f.out('f')
# ---- 背中（x は体の座標：絵とは左右が逆）
B=lambda *P: [(2450-1.28*x,250+1.28*y) for x,y in P]
g=G(X0,Wd,TEAL*.95); g.fill(B((1022,560),(995,745),(925,745),(960,560)),IND*.95); g.fill(B((1228,560),(1256,745),(1282,745),(1250,560)),IND); g.fill(B((925,703),(1322,703),(1330,800),(915,800)),IND*.95); g.fill(B((940,60),(940,330),(1310,330),(1310,60)),IND*.8)
for P in(B((1022,300),(1022,560),(1010,640),(996,745)),B((1228,300),(1230,560),(1240,640),(1254,745)),B((1246,300),(1250,560),(1262,640),(1278,745)),B((1122,560),(1122,703))): g.seam(P)
g.seam(B((1262,585),(1300,590),(1312,640),(1314,688),(1268,694)),ORG); g.seam(B((985,585),(960,620),(942,690)),ORG); g.seam(B((900,703),(1000,706),(1122,707),(1240,706),(1345,703))); g.seam(B((900,745),(1122,748),(1345,745)),st=False); g.out('b')
# ---- 袖：腕のまわりを開いた面。横は外向きを1000、前へ＋（1ラジアン=85）、縦は袖口で傾きに合わせる
SH=48; C=lambda *P: [(1.28*x-464+1000+SH,250+1.28*y) for x,y in P]; ZC=lambda *P: [(z+1000,y) for z,y in P]
s=G(733,534,IND*1.02); FB=[(150,400),(138,540),(132,700),(140,800),(128,900),(118,1012)]; BB=[(-236,400),(-232,700),(-226,860),(-236,1012)]
s.fill(ZC(*FB,(270,1012),(270,400)),TEAL); s.fill(ZC(*BB,(-270,1012),(-270,400)),TEAL)
s.seam(ZC(*FB)); s.seam(ZC(*BB)); s.seam(ZC((-150,700),(-140,780),(-150,900),(-140,1012)),a=.35,st=False)
s.seam(ZC((-150,512),(-80,488),(0,474),(80,482),(140,505)))
def raise_(P,w=3.,cl=LINE): m=s.mask(P,w,1.,smooth=False); s.mix(m,cl,.9); s.h+=.4*m; s.r-=.12*m
o=s.mask(C((312,204),(388,204),(388,384),(312,384)),None,1.5); s.mix(o,IND*.86,.8); s.seam(C((312,204),(388,204),(388,384),(312,384),(312,204)),a=.25)
sh=[(317,212),(383,212),(383,281),(350,303),(317,281)]; s.fill(C(*sh),NAVY*1.35); raise_(C(*sh,sh[0]),3.6,hx('a7b2cf')); raise_(C((322,217),(378,217),(378,278),(350,296),(322,278),(322,217)),1.2,hx('6f7ba0'))
for P in(((326,224),(345,250),(345,284)),((374,224),(355,250),(355,284)),((334,222),(350,240),(366,222)),((326,240),(337,256),(337,276)),((374,240),(363,256),(363,276))): raise_(C(*P),2.6)
for P in(((322,316),(350,336),(378,316),(378,330),(350,350),(322,330),(322,316)),((326,346),(342,358),(342,376),(326,366),(326,346)),((374,346),(358,358),(358,376),(374,366),(374,346))): raise_(C(*P),2.4)
s.strap(C((285,436),(308,462),(334,480),(350,505),(362,545)),6,ORG*.9); s.strap(C((360,540),(378,575),(396,612)),30,ORG,ORG*.5)
s.fill(ZC((-270,1016),(270,1016),(270,1300),(-270,1300)),NAVY*1.15); H_=lambda y: ZC((-270,y),(0,y),(270,y))
s.mix(s.mask(H_(1032),25,1.),LTH*1.4); s.seam(H_(1023),ORG,st=False); s.seam(H_(1041),ORG,st=False)
for y_ in(1066,1078): s.seam(H_(y_),st=False)
s.mix(s.mask(H_(1122),15,1.),LTH*1.4); [s.seam(H_(y_),ORG,st=False,a=.9) for y_ in(1104,1115,1129)]; [s.seam(H_(y_),st=False) for y_ in(1144,1154)]
def buckle(cx,cy,w,h): m=s.mask(ZC((cx-w,cy-h),(cx+w,cy-h),(cx+w,cy+h),(cx-w,cy+h),(cx-w,cy-h)),4.5,.9,smooth=False); s.mix(m,hx('b8764f')); s.h+=.5*m; s.r-=.3*m
buckle(84,1032,17,18); buckle(96,1122,20,17)
m=s.mask([(1000+60+24*np.cos(t),1200+14*np.sin(t)) for t in np.linspace(0,6.28,40)],2.2,.9); s.mix(m,LINE); s.h+=.3*m
s.seam(H_(1171),st=False); s.seam(H_(1226),ORG*.7,st=False); s.out('s')
