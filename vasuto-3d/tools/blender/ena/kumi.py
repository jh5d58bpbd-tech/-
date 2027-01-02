# エナの髪と花かんざしを Blender で組む。顔・体・衣装は元のまま。設定画は vasuto-tomori/docs/situ5/11-ena-fixed.jpg
# 使い方: python kumi.py 体.npz 出力.bin [確認.blend]
import sys,os,math,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from kihon import *
import kihon
from mathutils.bvhtree import BVHTree
kihon.AT.update(_=1024,kami=(0,0,1024,512),hana=(0,512,256,768),fuda=(256,512,384,768),ito=(384,512,512,768),fusa=(512,512,768,768),eda=(768,512,1024,768))
AP=np.load(sys.argv[1]); HB=BVHTree.FromPolygons([tuple(v) for v in AP['p']],[tuple(map(int,f)) for f in AP['t']])
HC=np.array([8,86,1.]); HR=np.array([72,68,81.]); J=[0]; rn=lambda s:np.random.default_rng(s)
head=lambda p:wt(len(p),[('head',1.)])
def onhead(a,f,o): return HC+np.array([math.sin(f)*math.sin(a),-math.cos(f),math.sin(f)*math.cos(a)])*(HR+o)
def hanasu(P,o):
    """体に刺さらないよう外へ出す。ずらす量は束にそってならす"""
    s=np.zeros((len(P),3))
    for i,q in enumerate(P):
        h=HB.find_nearest(Vector(q))
        if h[0] is None: continue
        e=np.array(q)-np.array(h[0]); n=-np.array(h[1]); dd=e@n # Y が下向きの目盛りなので、面の向きを返す
        if dd<o and np.linalg.norm(e)<60: s[i]=n*(o-dd)
    for _ in range(14): s=np.stack([np.convolve(np.pad(s[:,c],1,mode='edge'),[.25,.5,.25],'valid') for c in range(3)],1)
    return P+s*1.15
def mix3(t): return np.interp(t,[0,.10,.3,.75,1],[.74,.90,1.0,1.02,1.10])
def taba(G,w,th,dark=1.,head=False,sg=18,tip=1.,tw=0.,root=.55,k1=1.,mid=None,hoso=False,o=None,kx=None,saki=.55):
    """平たい葉の断面の束。G 通り道, w 幅, th 厚み"""
    J[0]+=1; j=J[0]; r=rn(j); P=hitoshi(spline(G,90),sg); P=P if head else hitoshi(hanasu(P,th+2 if o is None else o),sg); m=len(P); t=np.linspace(0,1,m); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
    C=np.where((P[:,1]<130)[:,None],HC,np.c_[P[:,0]*.25,P[:,1],np.full(m,6.)]) if mid is None else mid(P); N=P-C; N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    for i in range(1,m): N[i]=N[i]*.55+N[i-1]*.45; N[i]-=T[i]*(N[i]@T[i]); N[i]/=np.linalg.norm(N[i])+1e-9
    X=np.cross(T,N); c,s=np.cos(tw*t)[:,None],np.sin(tw*t)[:,None]; X,N=X*c+N*s,N*c-X*s; W=np.maximum(w*(root+(1-root)*ss(0,.18,t))*(1-ss(saki,1.02,t)**1.5),1.1); H=th*(.5+.5*ss(0,.2,t))*(1-ss(.5,1.,t)*.85)
    V=np.array([[P[i]+X[i]*a*W[i]/2+N[i]*b*H[i] for a,b in((-1,-.25),(-.42,.72),(.42,.72),(1,-.25),(-1,-.25))] for i in range(m)]).reshape(-1,3); tt=np.repeat(t,5); k=np.zeros(m) if head else np.clip((P[:,1]-130)/560,0,1.)*k1 if kx is None else kx(P)
    hw=np.ones(m) if head else 1-ss(150,380,P[:,1]); tone=(.80+.34*r.random())*dark; base=np.outer(mix3(t),np.array([.70,1.05,1.05,.70,.70])).reshape(-1)*tone; u=np.tile([.02,.30,.70,.98,.02],m)/16+((j*5)%16)/16
    Part(f'kami{j}',V,grid(m,5,0),uvat('kami',u,tt*tip),wt(m*5,[('head',np.repeat(hw,5)),('spine',np.repeat(1-hw,5))]),np.c_[base,base,base],.30,np.repeat(k,5),1,(j*.37)%1,ao=.8,mid=np.repeat(P-N*H[:,None]*.1,5,0)); q=PARTS[-1]; q.maru=np.repeat(N,5,0); q.hoso=hoso; return q
def amu(G,r0,r1,pitch,dark=1.,head=True,sg=7,th=.62,k1=1.,o=None):
    """三つ編み。三本の束が左右に入れかわりながら、芯 G にそう"""
    C=hitoshi(spline(G,160),160); C=C if head else hitoshi(hanasu(C,o or r0),160); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; L=d[-1]; n=int(L/pitch*6); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; B_=np.where((C[:,1]<160)[:,None],HC,np.c_[C[:,0]*.3,C[:,1],np.full(len(C),0.)]); N=C-B_; N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; X=np.cross(T,N)
    at=lambda A,s:np.array([np.interp(s,d,A[:,c]) for c in range(3)])
    # 編み目ひとつずつを、ふくらんだ葉の形で、左右から重ねる（芯の上で V の字に見える）
    for i in range(n//2):
        s0=(i+.0)/(n/2)*L; r=r0+(r1-r0)*(s0/L); sd=1 if i%2 else -1; ln=pitch*.92*(r/r0)**.5; Q=[]
        for q in np.linspace(0,1,5): s=min(L,s0+ln*q); c=at(C,s); x=at(X,s); nn=at(N,s); Q.append(c+x*sd*r*(1.0-1.15*q)+nn*r*th*(.25+.95*math.sin(pi*min(1,q*.9+.12))))
        taba(Q,r*1.22,r*.50,dark*(.96+.1*(i%3)/2),head=True,sg=sg,root=.35,mid=lambda P,c=at(C,s0+ln*.5)-at(N,s0+ln*.5)*r*1.6:np.broadcast_to(c,P.shape))
        q=PARTS[-1]
        if not head: y=q.p[:,1]; q.k=np.clip((y-130)/560,0,1)*k1; hw=1-ss(150,380,y); q.w=wt(len(y),[('head',hw),('spine',1-hw)]); q.ph[:]=.3
a_=np.linspace(-pi,pi,37); F_=np.linspace(.02,2.05,18); A,F=np.meshgrid(a_,F_); F=np.minimum(F,2.05-1.15*ss(.45,.8,np.cos(A))); A,F=A.ravel(),F.ravel(); V=HC+np.c_[np.sin(F)*np.sin(A),-np.cos(F),np.sin(F)*np.cos(A)]*(HR+1); Part('atama',V,grid(18,37,0),uvat('kami',np.tile(np.linspace(.02,.23,37),18),np.repeat(np.linspace(.05,.5,18),37)),head(V),(.55,.55,.62)) # 髪のすき間から見える、暗い下地
# ───── 頭の上：分け目から、編み込みの輪までなでつけた束
for L_,(o,n,w,dk) in enumerate([(7,26,28,.84),(12,24,21,1.0),(15,19,10,1.07)]):
    for i in range(n):
        r=rn(40*L_+i+1); a=pi+((i+.5)/n-.5)*2*2.25+r.normal(0,.03); e=max(0,abs(a-pi)-1.2)
        G=[onhead(a*.0+pi+(a-pi)*.9,.06+.10*e,o),onhead(a+(pi-a)*.06,.42,o+3),onhead(a+(pi-a)*.12,.82,o+4),onhead(a+(pi-a)*.18,1.20,o+4),onhead(a+(pi-a)*.22,1.50,o+2),onhead(a+(pi-a)*.25,1.74,o-3)]; taba(G,w*r.uniform(.85,1.15),5,dk,head=True,sg=13,root=.5)
# 編み込みの輪：両のこめかみから、後ろで少し下がってつながる
def wa(f0,f1,a0,a1,o): return [onhead(a,f0+(f1-f0)*ss(0,1,1-abs(a-pi)/max(abs(a0-pi),abs(a1-pi))),o) for a in np.linspace(a0,a1,15)]
for s in(1,-1):
    amu(wa(1.12,1.74,pi-s*(pi-1.10),pi+s*.05,13),12,16,25,sg=8); amu(wa(.82,1.42,pi-s*(pi-1.08),pi-s*.75,14),9,11,20,1.04)
# ───── 長い髪：輪の下から、本人の右後ろへ流れて大きく波うつ
def nagare(u,lay,l,sd,wis=False):
    """u -1..1：根もとの左右（+ が本人の左）。lay 0内 1中 2外"""
    r=rn(sd); a=pi-u*1.55; G=[onhead(a,1.45,4+3*lay),onhead(a+(pi-a)*.04,1.80,5+4*lay)]; y0=G[-1][1]; x0,z0=G[-1][0],G[-1][2]; n=14; A0=r.normal(0,.9)+u*1.1+lay; fq=r.uniform(5.2,7.8); amp=(17+17*r.random())*(1.35 if wis else 1); q1=r.normal(0,1); q2=r.normal(0,1)
    for i in range(n):
        t=(i+1)/n; y=y0+(l-y0)*t; h=(y-y0)/400; c=ss(0,.55,t); xc=6-46*ss(0,.28,h)-140*ss(.18,1.0,h)-12*h; zc=-96-30*ss(0,.3,h)-74*ss(.2,.95,h)+20*ss(1.0,1.35,h); sx=54+50*ss(.25,1.,h); sz=14+46*ss(.1,.9,h); wv=amp*ss(.05,.5,t)*math.sin(fq*t+A0); w2=amp*.7*ss(.05,.5,t)*math.cos(fq*t*.93+A0+.8)
        x=x0*(1-c)+(xc+sx*(u*.95+.16*q1))*c; z=z0*(1-c)+(zc-sz*(lay-.9)*.75-sz*.25*q2-abs(u)*8)*c; G.append(np.array([x+wv,y+wv*.12,z-w2]))
    d=G[-1]-G[-2]; d/=np.linalg.norm(d); q=r.choice([-1,1],p=[.7,.3]); G+=[G[-1]+d*16+np.array([q*7,2,-4]),G[-1]+d*26+np.array([q*22,0,-9])]; return G
sd=1000
for i,(a,l,w) in enumerate([(1.42,232,20),(1.62,240,24),(1.82,222,24),(2.02,212,22),(1.52,214,14)]): taba([onhead(a,1.25,8),onhead(a+.06,1.62,8),np.array([HC[0]+math.sin(a+.1)*70,142,HC[2]+math.cos(a+.1)*70]),np.array([HC[0]+math.sin(a+.2)*64,190,HC[2]+math.cos(a+.2)*80-4]),np.array([HC[0]+math.sin(a+.35)*56,l,-34+math.cos(a+.3)*74])],w,5,.86,sg=22,o=6) # 左耳の後ろ
for i in range(20): r=rn(3000+i); a=pi+((i+.5)/20-.5)*2*1.95; taba([onhead(a,1.42,5),onhead(a+(pi-a)*.05,1.78,4),np.array([HC[0]+math.sin(a)*66,140,HC[2]+math.cos(a)*74]),np.array([4+math.sin(a)*58-8,190,-10+math.cos(a)*72]),np.array([-4+math.sin(a)*54-18-34*max(0,math.sin(a)),r.uniform(228,262)-34*max(0,math.sin(a)+.25),-30+math.cos(a)*78])],30*r.uniform(.8,1.1),5,.74,sg=18,o=5) # 首すじ
for lay,n,w,l0,l1,dk in((0,22,38,420,570,.72),(1,26,33,410,590,.94),(2,24,26,370,560,1.07)):
    for i in range(n): sd+=1; r=rn(sd); u=(i+.5)/n*2-1; taba(nagare(u,lay,l0+(l1-l0)*r.random()-70*max(0,u),sd),w*r.uniform(.75,1.2),7,dk,sg=32,tw=r.normal(0,.6),o=7+3*lay)
for i in range(56): sd+=1; r=rn(sd); taba(nagare(r.uniform(-1,1),2+.6*r.random(),r.uniform(360,660),sd,True),r.uniform(3.5,7),2.4,1.12,sg=24,hoso=True,o=14)
# 背中の、太い編み束ひとつ
amu([onhead(pi+.10,1.72,18),onhead(pi+.28,2.05,26),np.array([-40,190,-136]),np.array([-62,250,-160]),np.array([-96,320,-194]),np.array([-136,390,-226]),np.array([-166,450,-244]),np.array([-184,500,-246])],21,11,34,1.05,head=False,o=10,sg=8)
# ───── 顔の横の束：右は胸の横へ長く、左は胸の前へ
for s,S in((-1,[(1.05,.42,66,420,22,50),(1.22,.42,80,470,27,34),(.95,.40,60,300,14,58),(1.38,.5,94,450,28,18),(1.12,.45,74,380,8,48),(1.5,.6,98,500,26,2),(1.3,.5,86,350,9,40),(1.0,.5,62,350,7,56)]),(1,[(1.02,.36,64,345,24,56),(1.16,.40,72,310,22,46),(.92,.36,58,262,13,60),(1.10,.38,68,372,10,56),(1.28,.45,78,250,16,36),(.98,.4,60,330,7,60)])):
    for i,(a,f0,x,l,w,z) in enumerate(S):
        r=rn(2000+i*2+(s>0)); q=r.uniform(0,2.2); wv=lambda y:13*math.sin((y-120)/36+q)*ss(150,250,y); zz=lambda y:z+(36 if s>0 else 30)*ss(165,290,y)-14*ss(330,430,y)
        G=[onhead(s*a*.30,.20,11),onhead(s*a*.78,.62,15),onhead(s*a,1.05,14),HC+np.array([s*(x+5),38,z+4])]+[np.array([8+s*(x+2+(14*ss(200,420,y) if s<0 else -12*ss(170,330,y)))+wv(y),y,zz(y)]) for y in np.linspace(172,l,8)]; G.append(G[-1]+np.array([r.uniform(-14,14),16,-2]))
        taba(G,w*r.uniform(.9,1.1),6,1.0-.06*(i%2),sg=32,tw=s*.35,o=7)
# ───── 前髪：分け目は真ん中より少し本人の左。右へ大きく流れ、左はこめかみへひらく
WA=.24
BG=[(-1.20,200,30,-6,.0),(-1.02,172,31,-14,.0),(-.84,148,32,-20,.0),(-.64,131,32,-24,.0),(-.44,121,31,-27,.0),(-.25,114,30,-30,.0),(-.07,108,28,-31,.02),(.08,110,26,-29,.05),(.20,106,22,-24,.05),
    (.27,86,20,20,.0),(.36,100,24,30,.0),(.52,116,28,32,.0),(.74,142,30,22,.0),(.94,168,28,13,.0),(1.10,196,26,7,.0)]
for L_,(o,wk,dk,dl,sh) in enumerate([(6,1.05,.90,0,0),(10,.66,1.02,-7,.08),(13,.20,1.12,-4,.03)]):
    for i,(a,l,w,dx,_) in enumerate(BG):
        r=rn(500+i+40*L_); a=a+sh*(1 if a>0 else -1)+(r.normal(0,.05) if L_==2 else 0); l=l+dl+r.uniform(-5,5); s=1 if a>WA else -1; b=WA+(a-WA)*.25; x=HC[0]+math.sin(a)*78+dx; z=HC[2]+math.cos(a)*88+3
        G=[onhead(b,.16,o),onhead(WA+(a-WA)*.55,.46,o+4),onhead(WA+(a-WA)*.86,.82,o+7),onhead(a,1.08,o+6),np.array([HC[0]+math.sin(a)*(77+o*.3)+dx*.45,(74+l)/2+6,HC[2]+math.cos(a)*(87+o*.4)+4]),np.array([x,l,z+1])]; taba(G,w*wk*1.12,5,dk,head=True,sg=20,tip=.85,root=.4,saki=.42)
for i in range(7): r=rn(700+i); a=r.choice([-1,1])*r.uniform(.5,1.0); G=[onhead(WA+(a-WA)*.3,.18,14),onhead(a*.8,.6,16),onhead(a,1.0,15),np.array([HC[0]+math.sin(a)*84,112,HC[2]+math.cos(a)*90]),np.array([HC[0]+math.sin(a)*82+np.sign(a)*2,r.uniform(150,200),HC[2]+math.cos(a)*88])]; taba(G,3.6,1.8,1.12,head=True,sg=14,tip=.85,hoso=True)
# ───── 花かんざし（本人の左耳の後ろ）：白い花三つ、つぼみの枝、赤い組ひも、文の札、藍の房
def basis(n,up=(0,-1,0)): n=np.array(n,float); n/=np.linalg.norm(n); x=np.cross(up,n); x/=np.linalg.norm(x); return np.stack([x,np.cross(n,x),n])
def hana(C,n,r,rot,cup=.42):
    M=basis(n)
    for j in range(5):
        a=rot+j*2*pi/5+.05*math.sin(j*7); V=[];UV=[]
        for v in np.linspace(0,1,6):
            wd=r*.46*(math.sin(pi*min(1,v*.80+.13))**.8)*(1-.55*max(0,v-.82)/.18)
            for u in np.linspace(-1,1,5): R_=r*(.08+.92*v); z=r*(cup*v**1.5-.16*max(0,v-.72)*3+.10*u*u*v); q=np.array([math.cos(a)*R_-math.sin(a)*u*wd,math.sin(a)*R_+math.cos(a)*u*wd,z+(.03*r if j%2 else 0)]); V.append(C+q@M); UV.append((u*.5+.5,v))
        UV=np.array(UV); Part('hana',np.array(V),grid(6,5,0),uvat('hana',UV[:,0],UV[:,1]),head(V),(1,1,1),.1,ao=.7,two=True)
    lathe('shin',[[.1,-r*.16],[r*.10,-r*.10],[r*.10,r*.05],[.1,r*.1]],C+M[2]*r*.12,'hana',head,(1.0,.86,.45),.1,8)
K=np.array([103,85,-34.]); S_=np.array([.80,-.08,-.10])
hana(K,(.9,-.12,.18),25,.3); hana(K+np.array([-3,-22,-26]),(.72,-.45,-.35),20,.9); hana(K+np.array([3,10,-34]),(.82,.10,-.45),18,.1); hana(K+np.array([-5,-31,-4]),(.6,-.75,.1),13,.5,.8)
eda=[K+np.array([-6,0,-20]),K+np.array([2,4,-52]),K+np.array([0,14,-80]),K+np.array([-3,24,-108])]; tube('eda',spline(eda,14),np.linspace(2.4,1.3,14),'eda',head(np.zeros((14,3))),(1,1,1),.1,6)
for i,(d_,y,r) in enumerate([(-58,-2,5.5),(-74,6,5),(-86,20,5.5),(-98,14,4.6),(-110,25,5.6),(-66,14,4)]): lathe('tsubomi',[[.1,-r*1.5],[r*.75,-r*.5],[r*.8,r*.4],[.1,r*1.1]],K+np.array([1+2*(i%2),y,d_]),'hana',head,(1,.98,.92),.1,8)
def himo(P,r=1.5,n=24): P=spline(P,n); tube('ito',P,r,'ito',head(np.zeros((n,3))),(1,1,1),.15,6)
k0=K+np.array([3,20,-8]); 
for s in(1,-1): himo([k0,k0+np.array([5,-6,11*s]),k0+np.array([5,3,20*s]),k0+np.array([4,11,10*s]),k0],1.7)
himo([k0,k0+np.array([3,8,3]),k0+np.array([2,16,2])],1.6,8); himo([k0,k0+np.array([5,14,-20]),k0+np.array([2,34,-38]),k0+np.array([1,58,-46])],1.5); himo([k0+np.array([0,-4,-18]),k0+np.array([4,12,-42]),k0+np.array([0,30,-62])],1.5)
for d_ in((0,0,0),(1,34,-38),(1,48,-44)): lathe('musu',[[.1,-4],[3.6,-1.5],[3.6,1.5],[.1,4]],k0+np.array(d_),'ito',head,(1,1,1),.15,8)
# 札
c=k0+np.array([2,16,2]); V=np.array([c+np.array([1.2*sd_,v*46,u*7.5]) for sd_ in(1,-1) for v in(0,.5,1) for u in(-1,1)]); g_=grid(3,2,0); Part('fuda',V,g_+[tuple(6+x for x in q[::-1]) for q in g_]+[(0,2,8,6),(2,4,10,8),(1,7,9,3),(3,9,11,5),(0,6,7,1),(4,5,11,10)],uvat('fuda',np.tile([0,1],6),np.tile(np.repeat([0,.5,1],2),2)),head(V),(1,1,1),.05,ao=.7,two=True,hard=True)
def fusa(C,d,r,l):
    d=np.array(d,float); d/=np.linalg.norm(d); P=np.array([C+d*t*l for t in np.linspace(0,1,9)]); w=lambda V:head(V); q=tube('fusa',P,r*np.array([.35,.75,.62,.55,.80,.92,1.,1.04,1.0]),'fusa',w,(1,1,1),.2,10,v0=0,v1=1); q.k=np.clip((q.p[:,1]-C[1])/l,0,1)*.0; tube('fusaW',P[2:4],r*.72,'ito',head(np.zeros((2,3))),(1,1,1),.1,8)
fusa(k0+np.array([2,62,2]),(0,1,0),6,38); fusa(k0+np.array([1,58,-46]),(0,1,-.1),6.4,44); fusa(k0+np.array([0,30,-62]),(.05,.75,-.65),6.4,42)
print('髪の束',J[0]); dasu(sys.argv[2],AP['p'],AP['t'],sys.argv[3] if len(sys.argv)>3 else None)
