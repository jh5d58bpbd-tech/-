# マヨイを Blender で組む（顔だけは、いまの設定画の顔を残す）。布は Blender の布の計算で落とす
# 使い方: python kumi.py 顔.npz 出力.bin [確認.blend]
# 目盛りは設定画の点：X は本人の左が +、Y は上から下（地面 1200）、Z は前が +。Blender へ渡す時だけ m と Z 上に直す
import bpy,sys,json,math,zlib,struct,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
U=1.72/1200; pi=math.pi; R=np.random.default_rng(7)
B=dict(hips=0,spine=1,head=2,armL=3,foreL=4,handL=5,armR=6,foreR=7,handR=8,legL=9,shinL=10,footL=11,legR=12,shinR=13,footR=14,skirt=16,hair=17)
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def tab(T,y): T=np.array(T,float); return np.array([np.interp(y,T[:,0],T[:,c]) for c in range(1,T.shape[1])])
bl=lambda p: np.c_[p[:,0]*U,-p[:,2]*U,(1200-p[:,1])*U]
un=lambda q: np.c_[q[:,0]/U,1200-q[:,2]/U,-q[:,1]/U]
# 絵の場所（2048 の中の x0,y0,x1,y1）
AT=dict(soto=(0,0,2048,640),uchi=(0,640,1024,1024),haori=(1024,640,2048,1024),sodeL=(0,1024,1024,1536),sodeR=(1024,1024,2048,1536),kami=(0,1536,1024,2048),ai=(1024,1536,1536,2048),
 shiro=(1536,1536,1792,1792),kawa=(1792,1536,2048,1792),hada=(1536,1792,1664,1920),tetsu=(1664,1792,1792,1920),ito=(1792,1792,1920,1920),muji=(1920,1792,2048,1920),tsuno=(1536,1920,1792,2048))
def uvat(r,u,v): a=AT[r]; m=3; return np.c_[(a[0]+m+np.clip(u,0,1)*(a[2]-a[0]-2*m))/2048,(a[1]+m+np.clip(v,0,1)*(a[3]-a[1]-2*m))/2048]
PARTS=[]
class Part:
    """p 点, f 四角形, uv, col 色, g つや, w 骨(番号と重み), k ゆれの深さ, kind 0体 1髪 2すそ 3左袖 4右袖, ph ゆれのずれ, ao 陰を受ける強さ"""
    def __init__(s,name,p,f,uv,w,col=(1,1,1),g=0.,k=0.,kind=0,ph=0.,ao=1.,two=False,hard=False,mid=None,edge=None):
        n=len(p); s.name=name; s.p=np.asarray(p,float); s.f=np.asarray(f,int); s.uv=uv; s.w=w; s.col=np.broadcast_to(np.asarray(col,float),(n,3)).copy(); z=lambda a: np.broadcast_to(np.asarray(a,float),(n,)).copy(); s.g=z(g); s.k=z(k); s.kind=kind; s.ph=z(ph); s.ao=ao; s.two=two; s.hard=hard; s.mid=mid; s.edge=np.full(n,99.) if edge is None else np.asarray(edge,float); PARTS.append(s)
def grid(nr,nc,close):
    f=[]; 
    for i in range(nr-1):
        for j in range(nc-1): a=i*nc+j; f.append((a,a+1,a+nc+1,a+nc))
    return f
def wt(n,d):
    o=np.zeros((n,4,2)); 
    for m,(b,v) in enumerate(d): o[:,m,0]=B[b] if isinstance(b,str) else b; o[:,m,1]=v
    return o
def wbody(p):
    y=p[:,1]; a=ss(470,610,y); h=1-ss(196,232,y); return wt(len(p),[('spine',(1-a)*(1-h)),('hips',a),('head',h)])
def wleg(p,s):
    y=p[:,1]; c='L' if s>0 else 'R'; a=ss(560,690,y); k=ss(800,905,y); f=ss(1062,1112,y); return wt(len(p),[('hips',1-a),('leg'+c,a*(1-k)),('shin'+c,a*k*(1-f)),('foot'+c,a*k*f)])
def warm(p,s):
    y=p[:,1]; c='L' if s>0 else 'R'; f=ss(385,475,y); i=1-ss(70,112,np.abs(p[:,0])); i=i*(1-ss(250,330,y)); return wt(len(p),[('arm'+c,(1-f)*(1-i)),('fore'+c,f*(1-i)),('spine',i)])
def wskirt(p):
    d=np.clip((p[:,1]-590)*U/.55,0,1); l=ss(-63,63,p[:,0]); fr=ss(20,110,p[:,2])*ss(470,640,p[:,1]); e=np.clip(.42*d+fr*(.50+.30*d),0,.95); return wt(len(p),[('hips',1-e),('legL',e*l),('legR',e*(1-l))])
def sup(a,rx,rz,n=2.4): c,s=np.cos(a),np.sin(a); return rx*np.sign(s)*np.abs(s)**(2/n),rz*np.sign(c)*np.abs(c)**(2/n) # a=0 が前、+ が本人の左
def tube(name,P,r,uvr,w,col=(1,1,1),g=0.,n=8,flat=1.,kind=0,k=0.,ph=0.,v0=0,v1=1,cap=True,up=(0,0,1),**q):
    """点の列にそう管。r は数か列。flat<1 で平たくなる"""
    P=np.asarray(P,float); m=len(P); r=np.broadcast_to(np.asarray(r,float),(m,)); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; X=np.cross(T,np.asarray(up,float)); X/=np.linalg.norm(X,axis=1)[:,None]+1e-9
    for i in range(1,m):
        if X[i]@X[i-1]<0: X[i]*=-1
    Y=np.cross(X,T); a=np.linspace(0,2*pi,n+1); V=(P[:,None]+X[:,None]*(np.cos(a)[None,:,None]*r[:,None,None])+Y[:,None]*(np.sin(a)[None,:,None]*r[:,None,None]*flat)).reshape(-1,3)
    u=np.tile(a/2/pi,m); v=np.repeat(np.linspace(v0,v1,m),n+1); kk=np.repeat(np.broadcast_to(np.asarray(k,float),(m,)),n+1); ww=w(V) if callable(w) else np.repeat(w,n+1,0)
    return Part(name,V,grid(m,n+1,0),uvat(uvr,u,v),ww,col,g,kk,kind,ph,mid=np.repeat(P,n+1,0),**q)
def spline(P,n):
    P=np.asarray(P,float); m=len(P); t=np.linspace(0,m-1,n); i=np.minimum(t.astype(int),m-2); f=(t-i)[:,None]; g=lambda j:P[np.clip(j,0,m-1)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def hitoshi(P,n): d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); return np.c_[[np.interp(t,d,P[:,i]) for i in range(3)]].T
def lathe(name,prof,C,uvr,w,col=(1,1,1),g=0.,n=20,rot=None,**q):
    a=np.linspace(0,2*pi,n+1); pr=np.array(prof,float); V=np.array([[r*np.sin(t),y,r*np.cos(t)] for r,y in pr for t in a]); V=V if rot is None else V@rot.T; V=V+np.array(C); return Part(name,V,grid(len(pr),n+1,0),uvat(uvr,np.tile(a/2/pi,len(pr)),np.repeat(np.linspace(0,1,len(pr)),n+1)),w(V) if callable(w) else np.repeat(w,len(V),0),col,g,**q)
def rotz(a): c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def rotx(a): c,s=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])

# ───────── 胴：白い着物
MUNE=[[206,33,31,2],[216,44,35,0],[228,70,42,-4],[242,90,49,-6],[262,98,54,-5],[300,94,57,-2],[340,86,56,0],[380,80,54,0],[430,80,56,0],[470,88,62,0],[530,96,68,-2],[600,98,70,-3]]
def mune(a,y,o=0.):
    a,y=np.broadcast_arrays(np.asarray(a,float),np.asarray(y,float)); rx,rz,cz=tab(MUNE,y.ravel()); x,z=sup(a.ravel(),rx+o,rz+o,2.3); return np.c_[x,y.ravel(),z+cz]
def shell(name,a0,a1,y0,y1,na,ny,o,uvr,w=wbody,uv=None,fold=None,fuchi=None,**q):
    """胴の外がわにそう面。a0,a1,y1,o は y の割合 t（0〜1）や角の割合 s の関数でもよい"""
    s,t=np.meshgrid(np.linspace(0,1,na),np.linspace(0,1,ny)); s,t=s.ravel(),t.ravel(); F=lambda f,*x:f(*x) if callable(f) else f
    yy=F(y0,s)+(F(y1,s)-F(y0,s))*t; a=F(a0,t)+(F(a1,t)-F(a0,t))*s; oo=F(o,s,t); p=mune(a,yy,oo if np.ndim(oo) else np.full(len(s),oo)); 
    if fold is not None: p=fold(p,s,t)
    u,v=(s,t) if uv is None else uv(s,t); return Part(name,p,grid(ny,na,0),uvat(uvr,u,v),w(p),mid=p*(0,1,0),edge=None if fuchi is None else fuchi(s,t),**q)
shell('mune',-pi,pi,206,470,49,20,0,'shiro',uv=lambda s,t:(np.abs(s*2-1)*.9+.05,t),col=(.97,.97,1.0))
# えり：内の青いえり、外の白いえり。胸で本人の左が上に重なる
def eri(name,pts,w0,o,uvr,col,w1=None,lift=5.,**q):
    P=spline(pts,22); m=len(P); W=np.linspace(w0,w1 or w0,m); T=np.gradient(P,axis=0); N=np.c_[T[:,1],-T[:,0]]; N/=np.linalg.norm(N,axis=1)[:,None]; V=[];c=5
    for i in range(m):
        for j in range(c):
            e=j/(c-1)*2-1; x,y=P[i,:2]+N[i]*e*W[i]/2; rx,rz,cz=tab(MUNE,np.array([y]))[:,0]; oo=o+lift*(1-e*e*.9)*.6; q_=np.clip(abs(x)/(rx+oo),0,.995); zf=(rz+oo)*(1-q_**2.3)**(1/2.3); z=cz+zf if P[i,2]>=0 else cz+zf*P[i,2]; 
            if P[i,2]<1 and P[i,2]>=0: z=cz+zf*P[i,2]
            V.append((x,y,z))
    V=np.array(V); return Part(name,V,grid(m,c,0),uvat(uvr,np.tile(np.linspace(.1,.9,c),m),np.repeat(np.linspace(0,1,m),c)),wbody(V),col,edge=np.tile([0,9,20,9,0],m),**q)
for s in(1,-1): eri(f'eriU{s}',[(s*30,198,-.7),(s*37,204,.1),(s*31,214,.9),(s*14,240,1),(-s*3,266,1)],15,2+(s>0)*2,'ai',(1.25,1.32,1.12))
for s in(1,-1): eri(f'eriS{s}',[(s*38,203,-.6),(s*47,211,.2),(s*41,226,.95),(s*22,266,1),(-s*8,322,1),(-s*30,372,1)],23,5+(s>0)*4,'shiro',(1.02,1.02,1.05),24)
# 胸に交わる細い赤いひも
for s in(1,-1):
    P=[]; 
    for x,y in spline([(s*44,214),(s*36,246),(s*4,300),(-s*34,352),(-s*52,384)],26): 
        rx,rz,cz=tab(MUNE,np.array([y]))[:,0]; o=14+(s>0)*2; P.append((x,y,cz+(rz+o)*(1-min(abs(x)/(rx+o),.99)**2.3)**(1/2.3)))
    tube(f'himoA{s}',P,1.9,'ito',wbody,n=6)
# ───────── 羽織：前のあいた藍の上着。えりの折り返しつき
fo=lambda p,s,t:p+np.c_[np.sin(s*71+t*3)*1.2*t,0*s,np.sin(s*53+t*2)*1.5*t]
shell('haori',lambda t:.60+.10*np.sin(t*pi)-.06*t,lambda t:2*pi-(.60+.10*np.sin(t*pi)-.06*t),lambda s:212+7*np.sin(s*pi*2-pi/2),396,61,20,lambda s,t:13+5*np.exp(-((s-.0)*26)**2)+5*np.exp(-((s-1)*26)**2)+3*t,'haori',uv=lambda s,t:(.0+.62*s,t),fold=fo,fuchi=lambda s,t:np.minimum(s,1-s)*300)
for s in(1,-1):
    y=np.linspace(208,392,18); t=(y-212)/184; a=s*(.60+.10*np.sin(np.clip(t,0,1)*pi)-.06*t); P=mune(a,y,17); P=np.r_[[[s*36,201,-16]],P]; tube(f'haoriE{s}',spline(P,24),6.5,'ai',wbody,col=(.95,.95,1.0),n=8,flat=.42,up=(s*.5,0,1))
# 帯：巻いた布のひだ。少しゆがんだ帯を四本、かさねる
for i,(y0,h,o,q) in enumerate([(376,26,13,.05),(396,25,16,-.10),(417,25,16,.08),(438,24,14,-.05)]):
    def ob(p,s,t,y0=y0,q=q,i=i): d=t*2-1; r=1+.055*(1-d*d)*1.; w=7*np.sin(s*2*pi+i*1.7)*q*8+2.2*np.sin(s*17+i*2); p=p.copy(); p[:,0]*=r; p[:,2]*=r; p[:,1]+=w; return p
    shell(f'obi{i}',-pi,pi,y0,y0+h,73,7,o,'ai',uv=lambda s,t,i=i:(.25*i+.24*t,np.abs((s*4)%2-1)*.98+.01),fold=ob,col=(.98,.98,1.02),fuchi=lambda s,t:np.minimum(t,1-t)*26)
# 帯の下：藍の前かけ布。ななめに重なる
for i,(a0,a1,f,g_) in enumerate([(-1.05,.42,lambda s:500+78*(1-s)**1.2,1.0),(-1.2,.20,lambda s:482+44*(1-s),1.10),(-.75,.62,lambda s:490+36*s*(1-s)+62*(1-s),.90)]):
    shell(f'mae{i}',a0,a1,442,f,26,9,lambda s,t,i=i:9+i*3.2+2.2*np.sin(s*19+t*5+i*2)+8*t,'ai',uv=lambda s,t,i=i:(.1+.25*i+.2*t,s),col=(g_,g_,g_*1.02),two=True,fuchi=lambda s,t:np.minimum((1-t)*90,np.minimum(s,1-s)*130))

# ───────── ズボン：ふくらんで、足首でしぼる
HAK=[[500,40,50,40],[560,48,58,46],[620,55,64,55],[700,60,67,60],[780,63,69,64],[860,64,69,65],[920,61,64,60],[950,55,53,49],[968,52,39,36],[978,51,33,31],[988,51,38,36],[1002,51,45,42]]
def hida(a,y,s):
    t=ss(560,900,y)*1.; k=ss(880,972,y); return 1+(.030*np.sin(5*a+y*.012+s)+.020*np.sin(9*a-y*.021+2*s)+.011*np.sin(17*a+y*.03))*(t+.25)+k*(.05*np.sin(14*a+s)+.04*np.sin(23*a+1.3))*(1-.5*ss(974,1000,y))
def leg(a,y,s,o=0.,n=2.1):
    a,y=[q.ravel() for q in np.broadcast_arrays(np.asarray(a,float),np.asarray(y,float))]; c,rx,rz=tab(HAK,y); h=hida(a,y,s); x,z=sup(a,(rx+o)*h,(rz+o)*h,n); return np.c_[s*c+x,y,z-3+4*ss(600,800,y)]
for s in(1,-1):
    Y=np.r_[np.linspace(505,930,30),np.linspace(940,1002,14)]; a=np.linspace(-pi,pi,57); A,YY=np.meshgrid(a,Y); p=leg(A,YY,s); u=(A.ravel()/2/pi+.5); Part(f'hakama{s}',p,grid(len(Y),57,0),uvat('ai',u*.98+.01,(YY.ravel()-500)/505),wleg(p,s),two=True)
# 右のももの白い布：三巻き
for i in range(4):
    y0=636+i*17; a=np.linspace(-pi,pi,49); t=np.linspace(0,1,5); A,T=np.meshgrid(a,t); d=T.ravel()*2-1; yy=y0+T*21+6*np.sin(A+i*1.9); p=leg(A,yy,-1,3.5+3.5*0); rr=3+2.5*(1-d*d)+(i%2)*1.2; c=p.copy(); c[:,0]=-tab(HAK,p[:,1])[0]; c[:,2]=1; n_=p-c; n_[:,1]=0; n_/=np.linalg.norm(n_,axis=1)[:,None]; p=p+n_*rr[:,None]; Part(f'momo{i}',p,grid(5,49,0),uvat('shiro',np.abs(A.ravel()/pi)*.98,.2*i+.18*T.ravel()),wleg(p,-1),(.84,.85,.90),edge=(1-np.abs(d))*9); print('もも',p.min(0).round(),p.max(0).round())
# すね、足首の白い布
for s in(1,-1):
    Y=np.linspace(960,1075,9); P=np.c_[np.full(9,s*51.),Y,np.full(9,2.)]; tube(f'sune{s}',P,np.interp(Y,[960,1010,1075],[27,25,23]),'hada',lambda p,s=s:wleg(p,s),n=16)
    for i in range(5):
        y0=1004+i*12.5; a=np.linspace(-pi,pi,33); t=np.linspace(0,1,4); A,T=np.meshgrid(a,t); d=T.ravel()*2-1; r=27.5+2.6*(1-d*d)+(i%2)*.9; yy=y0+T*16+5*np.sin(A+i*2.1+s); p=np.c_[s*51+np.sin(A.ravel())*r,yy.ravel(),2+np.cos(A.ravel())*r*1.02]; Part(f'maki{s}{i}',p,grid(4,33,0),uvat('shiro',np.abs(A.ravel()/pi)*.98,.19*i+.17*T.ravel()),wleg(p,s),(.84,.85,.89),edge=(1-np.abs(d))*8)
    for i,(x,l) in enumerate([(1,40),(.8,58)]): P=spline([(s*76,1022+i*5,4),(s*90,1018+i*12,2),(s*(98+6*x),1032+l*.5,-4),(s*(92+14*x),1022+l,-8)],12); tube(f'makiH{s}{i}',P,[5.5]*9+[5,3.4,.6],'shiro',lambda p,s=s:wleg(p,s),(.90,.91,.94),n=6,flat=.18,up=(0,0,1))

# ───────── ブーツ：筒、甲、つま先、縁、底、かかと、革帯三本と金具
def kutsu(s):
    W=lambda p:wleg(p,s); cx=s*52
    S=[[1052,33,33,0,2.1],[1058,35,35,0,2.1],[1074,33,34,0,2.1],[1096,31,35,1,2.1],[1114,30,35,2,2.15],[1128,30.5,39,6,2.2],[1139,31.5,45,12,2.2],[1149,33,53,20,2.2],[1158,35,62,28,2.2],[1168,36.5,69,34.5,2.25],[1176,37.5,72,37,2.3],[1182,37.5,72,37,2.35]]
    ys=np.r_[np.linspace(1052,1074,5),np.linspace(1080,1182,17)]; a=np.linspace(-pi,pi,41); T=np.array(S,float); V=[]
    for y in ys:
        rx,rz,c,n=[np.interp(y,T[:,0],T[:,i]) for i in(1,2,3,4)]; x,z=sup(a,rx,rz,n); f=np.clip(z/rz,0,1); x=x*(1-.10*f**2)-s*5*f**2*ss(1110,1170,y); z=z+c; yy=np.full(len(a),y)
        # 甲のしわと、つま先の丸み
        sh=1.6*np.sin(z*.22+y*.3)*ss(1108,1126,y)*(1-ss(1146,1158,y))*f; top=0*z; V+=list(np.c_[cx+x,yy-sh+top*(1-ss(1168,1182,y)),z])
    V=np.array(V); Part(f'boots{s}',V,grid(len(ys),41,0),uvat('kawa',np.tile(a/2/pi+.5,len(ys)),np.repeat((ys-1052)/130,41)),W(V),(.92,.92,.95),g=.45,mid=np.c_[np.full(len(V),cx),V[:,1],np.clip(V[:,2],0,60)])
    def sole(nm,y0,y1,o,z0,z1,col,uvr='muji',g=.1):
        V=[]; rows=[(y0,o-1.5),(y0+1.2,o),(y1-1.2,o),(y1,o-1.5),(y1,-60)]
        for y,oo in rows:
            x,z=sup(a,max(39+oo,1),max(72+oo,1),2.45); f=np.clip(z/72,0,1); x=x*(1-.10*f**2)-s*5*f**2; z=np.clip(z+37,z0,z1); V+=list(np.c_[cx+x,np.full(41,y),z])
        V=np.array(V); Part(nm+str(s),V,grid(5,41,0),uvat(uvr,np.tile(a/2/pi+.5,5),np.repeat([0,.1,.9,1,1],41)),W(V),col,g,hard=True)
    sole('fuchi',1179,1186,4.5,-99,199,(.44,.37,.33)); sole('soko',1185,1200,3.2,8,199,(.16,.15,.20)); sole('kakato',1185,1200,2.8,-99,-2,(.15,.14,.19))
    for i,(y,tilt,o) in enumerate([(1070,.02,5),(1096,-.06,5.4),(1124,.24,5.4)]):
        b=np.linspace(-pi,pi,37); V=[]
        for e,oo in((-7,-3),(-7,o-.6),(-6,o),(6,o),(7,o-.6),(7,-3)):
            yy=y+e-np.cos(b)*tilt*34; rx,rz,c,n=[np.interp(yy,T[:,0],T[:,i]) for i in(1,2,3,4)]; x=[];z=[]
            for j in range(37): xx,zz=sup(b[j],rx[j]+oo,rz[j]+oo,n[j]); x.append(float(xx)); z.append(float(zz)+c[j])
            V+=list(np.c_[cx+np.array(x),yy,np.array(z)])
        V=np.array(V); Part(f'beruto{s}{i}',V,grid(6,37,0),uvat('kawa',np.tile(np.linspace(0,1,37),6),np.repeat([.1,.12,.15,.3,.33,.35],37)),W(V),(.70,.70,.76),.5,hard=True,mid=np.c_[np.full(len(V),cx),V[:,1],np.full(len(V),8.)])
        # 金具。外がわの前ななめ
        q=s*.78; M=[]; 
        for dx,dy in((-10,-10),(10,-10),(10,10),(-10,10),(-10,-10)):
            aa=q+dx/40; yy=y+dy-math.cos(aa)*tilt*34; rx,rz,c,n=[np.interp(yy,T[:,0],T[:,i]) for i in(1,2,3,4)]; x,z=sup(np.array([aa]),rx+o+2.6,rz+o+2.6,n); M.append((cx+x[0],yy,z[0]+c))
        M=np.array(M); L=np.concatenate([np.linspace(M[i],M[i+1],5)[:-1] for i in range(4)]+[M[-1:]]); tube(f'kanagu{s}{i}',L,2.0,'tetsu',W,(.74,.68,.56),.8,n=6); tube(f'kanaguP{s}{i}',[(M[0]+M[3])/2,(M[0]+M[1]+M[2]+M[3])/4+np.array([s*1.5,0,1.5]),(M[1]+M[2])/2],1.5,'tetsu',W,(.74,.68,.56),.8,n=5)
    for nm,aa,w_ in(('tsume',.62,1.7),('kou',.20,1.2)): # つま先の切りかえと、甲の縫い目
        L=[]
        for q in np.linspace(-1,1,25):
            th=q*(1.15 if nm=='tsume' else .9); yy=(1180-38*(1-abs(q)**2.4)) if nm=='tsume' else 1172-50*(1-abs(q)**1.6); rx,rz,c,n=[np.interp(yy,T[:,0],T[:,i]) for i in(1,2,3,4)]; x,z=sup(np.array([th]),rx+.8,rz+.8,n); f=np.clip(z[0]/rz,0,1); L.append((cx+x[0]*(1-.10*f*f)-s*5*f*f*float(ss(1110,1170,yy)),yy,z[0]+c))
        tube(f'{nm}{s}',hitoshi(np.array(L),30),w_,'kawa',W,(.40,.42,.52),.3,n=6)
for s in(1,-1): kutsu(s)

# ───────── 糸巻き：真鍮の板、巻いた糸、鈴、藍の房
IC=np.array([86,404,96.]); IR=rotz(-.07)@rotx(-.05); wsp=lambda p:wt(len(p),[('spine',.55),('hips',.45)]); BR=(.62,.53,.43)
for s in(-1,1): lathe(f'ita{s}',[[.1,s*36.],[31,s*36.],[35,s*37.2],[36.5,s*39.5],[36.5,s*43.5],[35,s*46],[30,s*47.2],[22,s*46.4],[20,s*47.4],[.1,s*47.4]],IC,'tetsu',wsp,BR,.85,28,IR)
lathe('ito0',[[26,-36],[27.5,-30],[28,0],[27.5,30],[26,36]],IC,'ito',wsp,(.55,.55,.55),0,24,IR)
m=26*9; t=np.linspace(0,1,m); an=t*26*2*pi; rr=28.6+.7*np.sin(t*97)+.5*np.sin(t*41); P=np.c_[np.sin(an)*rr,-34+68*t+1.6*np.sin(an*.5+t*30)*np.sin(t*pi),np.cos(an)*rr]@IR.T+IC; tube('itoM',P,1.95,'ito',wsp,(1.0,1.0,1.0),.05,n=4)
for i,y in enumerate([-22,-4,15,27]): an=np.linspace(0,2*pi,34); P=np.c_[np.sin(an)*30.6,y+5*np.sin(an+i*2),np.cos(an)*30.6]@IR.T+IC; tube(f'itoN{i}',P,1.6,'ito',wsp,(1.15,1.1,1.1),.05,n=5)
whp=lambda p:wt(len(p),[('hips',.8),('spine',.2)]); SC=np.array([90,486,99.]); ks=lambda p:np.clip((p[:,1]-450)/260,0,.45)
def sway(q): q.kind=2; q.k=ks(q.p); return q
sway(tube('tsuri',[IC+IR@np.array([0,46,0]),(89,462,98),(90,474,99)],2.3,'ito',whp,n=6)); sway(lathe('tama',[[.1,-5],[4.4,-3],[5,0],[4.4,3],[.1,5]],(89.5,464,98.5),'ito',whp,(.9,.9,.9),.1,10))
sway(lathe('suzu',[[.1,-15],[7,-13.4],[12,-9],[14.4,-3],[15.2,-1.6],[15.2,1.6],[14.4,3],[12,9],[7,13.4],[.1,15]],SC,'tetsu',whp,(.92,.76,.48),.9,22)); sway(tube('suzuA',[SC+np.array([-8,4,11.6]),SC+np.array([0,6,13.9]),SC+np.array([8,4,11.6])],1.3,'muji',whp,(.10,.08,.07),n=5))
sway(lathe('fusaT',[[3,501],[5.4,504],[6,509],[4.6,513]],(90,0,99),'tetsu',whp,BR,.9,12)); sway(lathe('fusa',[[3.4,511],[7.5,520],[9.5,545],[10.5,572]],(90,0,99),'ai',whp,(1.25,1.25,1.75),.1,14))
for i in range(18): a=i/18*2*pi; sway(tube(f'fusaI{i}',spline([(90+math.sin(a)*4,511,99+math.cos(a)*4),(90+math.sin(a)*8.6,524,99+math.cos(a)*8.6),(90+math.sin(a)*10.6,550,99+math.cos(a)*10.6),(90+math.sin(a)*11.8,578+(i*7%5)*1.6,99+math.cos(a)*11.8)],8),[1.7]*7+[.6],'ai',whp,(1.5,1.5,2.1) if i%2 else (1.0,1.0,1.5),.1,n=5))
# 銀の帯ひもと結び、たれ
SI=(.86,.86,.93)
for i,(y,o) in enumerate([(402,23),(411,24)]): a=np.linspace(-pi,pi,60); P=mune(a,y+(5-3*i)*np.sin(a*1+.6),o); tube(f'obihimo{i}',P,2.8-.3*i,'shiro',wbody,SI,.15,n=7)
MB=mune(np.array([-.42]),np.array([408]),29)[0]; lathe('musubi',[[.1,-8],[6,-6],[8.4,0],[6,6],[.1,8]],MB,'shiro',wbody,SI,.15,12)
for i,(dx,l,b) in enumerate([(-20,44,6),(-9,56,8),(11,52,8),(21,40,6)]): P=spline([MB+(0,0,2),MB+(dx*.9,-7,b+3),MB+(dx*1.15,l*.5,b+2),MB+(dx*.9,l,b-1),MB+(dx*.45,l*.55,b-4),MB+(0,4,0)],20); q=tube(f'wa{i}',P,4.6,'shiro',whp,SI if i%2 else(.72,.73,.82),.12,n=7,flat=.30); q.kind=2; q.k=np.clip((q.p[:,1]-400)/700,0,.1)
TARE=[(-2,0,0,5.8,[(0,2,2),(-4,60,2),(-10,160,8),(-18,270,15),(-27,372,24),(-32,440,30)]),(1,1,1,5.0,[(2,2,3),(6,60,4),(5,140,9),(1,230,16),(-4,322,24)])]
for i,(a_,b_,c_,w_,pts) in enumerate(TARE): P=spline([MB+np.array(q) for q in pts],30); r=np.r_[np.linspace(w_*.7,w_*1.15,27),[w_*1.1,w_,w_*.9]]; tube(f'tare{i}',P,r,'shiro',wskirt,SI if i==0 else(.74,.75,.83),.1,n=8,flat=.2,kind=2,k=np.clip((P[:,1]-430)/460,0,.8),ph=.3*i)

# ───────── 布の計算
def nuno(name,P,nc,pin,hits,frames=30,grav=.35,mass=.25,bend=.6,tens=14,shrink=0.):
    """P: 行×列の点（設定画の目盛り）。上の行を止めて落とす。hits は当たる形"""
    sc=bpy.context.scene; me=bpy.data.meshes.new(name); q=bl(P); nr=len(P)//nc; me.from_pydata([tuple(v) for v in q],[],grid(nr,nc,0)); ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob)
    vg=ob.vertex_groups.new(name='pin'); 
    for i in range(len(P)):
        if pin[i]>0: vg.add([i],float(pin[i]),'REPLACE')
    hs=[]
    for h in hits:
        hm=bpy.data.meshes.new(name+'h'); hm.from_pydata([tuple(v) for v in bl(h[0])],[],[tuple(map(int,f)) for f in h[1]]); ho=bpy.data.objects.new(name+'h',hm); sc.collection.objects.link(ho); ho.modifiers.new('c','COLLISION'); ho.collision.thickness_outer=.006; hs.append(ho)
    m=ob.modifiers.new('cloth','CLOTH'); s=m.settings; s.quality=6; s.mass=mass; s.tension_stiffness=s.compression_stiffness=tens; s.shear_stiffness=5; s.bending_stiffness=bend; s.air_damping=2; s.vertex_group_mass='pin'; s.pin_stiffness=1; s.effector_weights.gravity=grav; m.collision_settings.use_collision=True; m.collision_settings.distance_min=.005; m.collision_settings.use_self_collision=False; m.point_cache.frame_start=1; m.point_cache.frame_end=frames
    for f in range(1,frames+1): sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(dg).to_mesh(); o=np.empty(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',o); o=un(o.reshape(-1,3)); print(name,'動いた量',np.abs(o-P).max().round(),np.linalg.norm(o-P,axis=1).mean().round(1)); sc.frame_set(1)
    for x in hs+[ob]: bpy.data.objects.remove(x,do_unlink=True)
    return o if np.isfinite(o).all() else P
def yabure(u,seed,deep,base):
    """裂けたすその長さ（1 がいちばん長い）。大きな三角の切れこみと、細かなほつれ"""
    r=np.random.default_rng(seed); n=len(u); x=np.cumsum(r.uniform(.5,1.5,int(base)+2)); x=(x-x[0])/(x[-2]-x[0]); h=np.where(np.arange(len(x))%2==0,1-r.uniform(0,.30,len(x)),1-deep*r.uniform(.45,1.,len(x))); L=np.interp(u,x[:-1],h[:-1]); return np.clip(L-deep*.16*r.random(n),.2,1)
obst=[(q.p,q.f) for q in PARTS if q.name.startswith(('hakama','mune','obi'))]
def suso(name,a0,a1,nc,nr,y0,y1,top,hem,fl,seed,deep,base,reg,col,hits,frames=26,fx=0,inner=0.,ph=0.,fr=None):
    """腰から開くすそ。a は体のまわりの角（0 が前、+ が左）"""
    u=np.linspace(0,1,nc); a=a0+(a1-a0)*u; L=yabure(u,seed,deep,base); ends=np.minimum(u,1-u); Y1=y0+(y1-y0)*L
    P=[]
    for i in range(nr):
        t=i/(nr-1); y=y0+(Y1-y0)*t; g=(y-y0)/(y1-y0); rx0,rz0,cz=tab(MUNE,np.minimum(y,600)); g=(y-452)/(y1-452) if inner else g; g=g**(1.25 if inner else 1.); rx=(rx0+top)*(1-g)+hem[0]*g-inner; rz=(rz0+top)*(1-g)+np.where(np.cos(a)>0,hem[1],hem[2])*g-inner; f=1+(fl*np.sin(a*fx+1.1*seed)+fl*.6*np.sin(a*fx*1.73+seed*2.3)+fl*.35*np.sin(a*fx*2.9+seed))*g**.8; x,z=sup(a,rx*f,rz*f,2.15); P.append(np.c_[x,y,z+cz*(1-g)])
    P=np.concatenate(P); t=np.repeat(np.linspace(0,1,nr),nc); g=(P[:,1]-y0)/(y1-y0); pin=np.where(t<.06,1,.30*(1-t)+.07); Q=nuno(name,P,nc,pin,hits,frames,.34,.22,.5,12); e=np.linalg.norm(Q[:,[0,2]],axis=1); e0=np.linalg.norm(P[:,[0,2]],axis=1); k=(1-.06*g)*e0/np.maximum(e,1); k=np.where(k>1,k,1+(k-1)*(.0 if inner else .3)); Q=np.c_[Q[:,0]*k,Q[:,1]*.55+P[:,1]*.45,Q[:,2]*k]
    vv=g; uu=np.tile(u,nr); q=Part(name,Q,grid(nr,nc,0),uvat(reg,uu,vv),wskirt(Q),col,0,np.clip(g,0,1)*.95,2,ph+np.floor(uu*7)*.13,two=True,mid=Q*(0,1,0)); q.edge=(1-t)*(np.tile(Y1,nr)-y0); return q
d=pi/180
# 内がわの藍の裂け布 → 外がわの白い着物
q_u=suso('uchi',30*d,330*d,150,18,560,1080,20,(290,168,280),.050,3,.50,26,'uchi',(1,1,1),obst,22,11,inner=12.,ph=.5)
q_s=suso('soto',13*d,318*d,190,26,452,1010,15,(306,178,292),.045,5,.60,24,'soto',(1,1,1),obst,26,9)
# 前の左の、長い一枚（月の模様）。右の細い一枚
q_f=suso('mae',-2*d,44*d,34,24,450,985,19,(292,190,278),.03,8,.42,6,'soto',(1,1,1),obst,22,7,ph=.2); q_f.uv=uvat('soto',np.tile(np.linspace(.86,1,34),24),np.clip((q_f.p[:,1]-450)/580,0,1))

# ───────── 袖
SR=[[335,38,38],[430,47,46],[500,55,56],[560,66,64],[640,90,84],[700,98,90]]
def arm(y): return np.interp(y,[235,430,630,720],[102,150,164,168]),np.interp(y,[235,430,630,720],[-28,-32,8,14]) # 腕の中心
def sode(name,s,y0,y1,nc,nr,o,seed,deep,base,reg,col,v0,v1,hits,fx,fl=.05,frames=20,tilt=26,sim=True,kk=(335,640),ph=0.):
    a=np.linspace(-pi,pi,nc); u=(a+pi)/2/pi; L=yabure(u,seed,deep,base); L[-1]=L[0]; out=np.sin(a)*1. # a=0 前, +π/2 外がわ
    Y1=y0+(y1-y0)*L-tilt*np.clip(-out,0,1)*0-tilt*ss(.1,1,out); P=[]
    for i in range(nr):
        t=i/(nr-1); y=y0+(Y1-y0)*t; rx,rz=tab(SR,y); cx,cz=arm(y); g=(y-y0)/(y1-y0); f=1+(fl*np.sin(a*fx+seed)+fl*.7*np.sin(a*(fx*2-1)+seed*2))*g**.7; x,z=sup(a,(rx+o)*f,(rz+o)*f,2.1); x=np.where(x<0,x*(1-.34*g),x*(1+.20*g)); P.append(np.c_[s*(cx+x),y,cz+z])
    P=np.concatenate(P); t=np.repeat(np.linspace(0,1,nr),nc); 
    if sim: pin=np.where(t<.10,1,.25*(1-t)+.06); Q=nuno(name,P,nc,pin,hits,frames,.25,.2,.4,10); Q=P*.62+Q*.38; j=np.arange(nr)*nc; m=(Q[j]+Q[j+nc-1])/2; Q[j]=m; Q[j+nc-1]=m
    else: Q=P
    g=(Q[:,1]-y0)/(y1-y0); q=Part(name,Q,grid(nr,nc,0) if s>0 else [f[::-1] for f in grid(nr,nc,0)],uvat(reg,np.tile(u,nr),v0+(v1-v0)*np.clip(g,0,1)),warm(Q,s),col,0,np.clip((Q[:,1]-kk[0])/(kk[1]-kk[0]),0,1.15),3 if s>0 else 4,ph,two=True,mid=np.c_[s*arm(Q[:,1])[0],Q[:,1],arm(Q[:,1])[1]]); q.edge=(1-t)*(np.tile(Y1,nr)-y0); return q
for s in(1,-1):
    Y=np.linspace(300,628,12); cx,cz=arm(Y); AP=np.c_[s*cx,Y,cz]; Ah=tube(f'ude{s}',AP,np.interp(Y,[300,430,560,628],[25,22,18,14.5]),'shiro',lambda p,s=s:warm(p,s),(.74,.78,.80),n=14)
    hit=[(Ah.p,Ah.f)]; reg='sodeL' if s>0 else 'sodeR'
    sode(f'sodeU{s}',s,430,716,57,13,-6,11+s,.40,15,'uchi' if s>0 else 'sodeR',(1,1,1),.34 if s>0 else .45,1.,hit,9,.06,16,20,ph=.4)
    sode(f'sode{s}',s,330,640,65,16,0,21+s,.13,13,reg,(1,1,1),0,1,hit,7,.055,18,24)
    # 肩からひじまでの、短い藍の袖。肩は羽織の中へ
    Y=np.linspace(0,1,15); a=np.linspace(-pi,pi,45); V=[];UVv=[]
    for t in Y:
        # 肩口は首の付け根へ入りこみ、そこから腕にそって下りる
        yc=np.interp(t,[0,.12,.28,1],[238,240,262,414]); ax,az=arm(max(yc,235)); cx0=np.interp(t,[0,.12,.28,1],[62,86,104,ax]); rx=np.interp(t,[0,.12,.28,.6,1],[26,37,46,55,66]); rz=np.interp(t,[0,.12,.28,.6,1],[38,46,52,57,66]); rl=np.interp(t,[0,.28,1],[1.25,.45,.10]); f=1+(.035*np.sin(a*6+s)+.03*np.sin(a*11+2))*t; x,z=sup(a,rx*f,rz*f,2.2); hem=6*np.cos(a*2)*t; V+=list(np.c_[s*(cx0+x*np.cos(rl)*1.0),yc-x*np.sin(rl)*.85+hem,np.interp(t,[0,1],[-6,az])+z])
    V=np.array(V); g=grid(15,45,0); Part(f'kata{s}',V,g if s>0 else [f[::-1] for f in g],uvat('haori',.64+.34*np.tile((a+pi)/2/pi,15),np.repeat(Y,45)),warm(V,s),k=np.clip((V[:,1]-350)/900,0,.08),kind=3 if s>0 else 4,two=True,edge=np.repeat((1-Y)*170,45))
    e=V[-45:]; tube(f'kataF{s}',e,3.2,'ai',lambda p,s=s:warm(p,s),(.75,.75,.85),n=6,kind=3 if s>0 else 4,k=.07)

# ───────── 赤い糸：糸巻きから、体の横と後ろをまわってすそへ流れる
q_=spline([IC+(-26,30,20),(30,492,104),(-50,520,106),(-128,590,76),(-176,690,20),(-206,790,-60),(-170,900,-150),(-60,985,-215),(70,1010,-225),(170,990,-170),(205,1040,-110),(160,1090,-90)],90); tube('nagare',q_,1.5,'ito',wskirt,n=5,kind=2,k=np.clip((q_[:,1]-470)/520,0,.95),ph=.1)
q_=spline([IC+(26,36,18),(128,470,70),(150,540,30),(160,610,20)],24); tube('nagare2',q_,1.4,'ito',wskirt,n=5,kind=2,k=np.clip((q_[:,1]-470)/520,0,.95))

# ───────── 角
for s in(1,-1):
    t=np.linspace(0,1,20); P=np.c_[s*(36+15*t+3*t*t-17*t**3),30-62*t,54-26*t+18*t*t]; tube(f'tsuno{s}',P,(10.5*(1-t)**.72+.5)*(1+.030*np.sin(t*44)*(1-t)),'tsuno',lambda p:wt(len(p),[('head',1.)]),(1.0,1.0,1.03),.25,n=14); tube(f'tsunoN{s}',P[:3],[12.5,12.5,11],'tsuno',lambda p:wt(len(p),[('head',1.)]),(.75,.76,.84),.1,n=14)

# ───────── 髪：一本ずつ立体の束。根もとは頭の丸み、先は細くはねる
AP=np.load(sys.argv[1]); HB=BVHTree.FromPolygons([tuple(v) for v in AP['p']],[tuple(map(int,f)) for f in AP['t']])
HC=np.array([0,70,20.]); HR=np.array([69,73,74.])
a=np.linspace(-pi,pi,41); ph_=np.linspace(0.02,1.95,18); A,F=np.meshgrid(a,ph_); d_=np.c_[(np.sin(F)*np.sin(A)).ravel(),-np.cos(F).ravel(),(np.sin(F)*np.cos(A)).ravel()]
front=ss(.55,.9,np.cos(A).ravel()); lim=1.95-.95*front; F2=np.minimum(F.ravel(),lim); d_=np.c_[np.sin(F2)*np.sin(A).ravel(),-np.cos(F2),np.sin(F2)*np.cos(A).ravel()]
p=HC+d_*(HR-1); Part('atama',p,grid(18,41,0),uvat('kami',np.tile(np.linspace(.02,.23,41),18),np.repeat(np.linspace(.05,.5,18),41)),wt(len(p),[('head',1.)]),(.70,.72,.80))
HAIR=0
# 髪が羽織に刺さらないよう、体の軸から外へ逃がす。急に曲がらないよう、ずらす量は束にそってならす
_q=[q for q in PARTS if q.name.startswith(('haori','kata'))]; _o=np.cumsum([0]+[len(q.p) for q in _q]); FUKU=BVHTree.FromPolygons([tuple(v) for q in _q for v in q.p],[tuple(int(x)+int(o) for x in f) for q,o in zip(_q,_o) for f in q.f])
def nigasu(P,o):
    s=np.zeros(len(P)); D=np.zeros((len(P),3))
    for i,q in enumerate(P):
        c=np.array([q[0]*.45,q[1],-8.]); d=q-c; d[1]=-.35*np.linalg.norm(d); r=np.linalg.norm(d); d/=r+1e-9; D[i]=d
        if 205<q[1]<480:
            h=FUKU.ray_cast(Vector(c+d*(r+72)),Vector(-d),72+o)
            if h[0] is not None: s[i]=min(66,72+o-h[3])
    for _ in range(3): s=np.maximum(s,np.convolve(np.pad(s,1,mode='edge'),[.3,.4,.3],'valid'))
    for i in range(1,len(s)): s[i]=max(s[i],s[i-1]*.80)
    return P+D*s[:,None]
def taba(G,w,th,lay,dark=1.,head=False,sg=18,ph=None,tip=1.,tw=0.,hk=None):
    """G: 通り道。w 幅, th 厚み。断面は、ふくらんだ葉の形"""
    global HAIR; HAIR+=1; j=HAIR; P=hitoshi(spline(G,90),sg); P=P if head else hitoshi(nigasu(P,th+2),sg); m=len(P); t=np.linspace(0,1,m); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; C=np.where((P[:,1]<130)[:,None],HC,np.c_[P[:,0]*.25,P[:,1],np.full(m,6.)]); N=P-C; N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    for i in range(1,m): N[i]=N[i]*.55+N[i-1]*.45; N[i]-=T[i]*(N[i]@T[i]); N[i]/=np.linalg.norm(N[i])+1e-9
    X=np.cross(T,N); c,s=np.cos(tw*t)[:,None],np.sin(tw*t)[:,None]; X,N=X*c+N*s,N*c-X*s; W=w*(.55+.45*ss(0,.18,t))*(1-ss(.52,1.02,t)**1.5*1.)*1.; W=np.maximum(W,1.1); H=th*(.5+.5*ss(0,.2,t))*(1-ss(.5,1.,t)*.85)
    sec=[(-1,-.25),(-.42,.72),(.42,.72),(1,-.25),(-1,-.25)]; V=np.array([[P[i]+X[i]*sx*W[i]/2+N[i]*sy*H[i] for sx,sy in sec] for i in range(m)]).reshape(-1,3); tt=np.repeat(t,5); k=np.zeros(m) if head else np.clip((P[:,1]-120)/620,0,1.)
    hw=np.ones(m) if head else 1-ss(130,330,P[:,1]); w_=wt(m*5,[('head',np.repeat(hw,5)),('spine',np.repeat(1-hw,5))]); tone=(.93+.14*R.random())*dark; sh=np.array([.86,1.03,1.03,.86,.86]); base=np.outer(mix3(t),sh).reshape(-1)*tone; col=np.c_[base*(1-.02*tt),base,base*(1+.02*(1-tt))]
    iu=(j*5)%16; u=np.tile([.02,.30,.70,.98,.02],m)/16+iu/16; Part(f'kami{j}',V,grid(m,5,0),uvat('kami',u,tt*tip),w_,col,.30,np.repeat(k,5),1,(j*.37)%1 if ph is None else ph,ao=.75,mid=np.repeat(P-N*H[:,None]*.1,5,0)); PARTS[-1].maru=np.repeat(N,5,0)
def mix3(t): return np.interp(t,[0,.10,.3,.75,1],[.70,.90,1.0,1.02,1.08])
def onhead(a,f,o): dd=np.array([math.sin(f)*math.sin(a),-math.cos(f),math.sin(f)*math.cos(a)]); return HC+dd*(HR+o)
def push(P,o):
    for i,q in enumerate([] if 1 else P): # 頭の丸みは onhead が守る
        h=HB.find_nearest(Vector(q)); 
        if h[0] is not None:
            e=np.array(q)-np.array(h[0]); n=np.array(h[1]); dd=e@n
            if dd<o and np.linalg.norm(e)<40: P[i]=np.array(q)+n*(o-dd)
    return P
# 後ろと横の長い髪：三つの層。外へ広がり、波をうち、先ではねる
def nagai(a,lay,l,w,fl,sd,wis=False):
    r=np.random.default_rng(sd); sg_=1 if math.sin(a)>=0 else -1; e=abs(a-pi); o=lay; u=sg_*(1.0+.0*e); G=[onhead(pi+(a-pi)*1.0,.03+.05*r.random(),o)]
    for f in(.35,.75,1.15,1.5): G.append(onhead(a+r.normal(0,.015),f,o+2*math.sin(f*2)))
    y0=G[-1][1]+26; n=11; A0=r.uniform(0,6.28); amp=(13+10*r.random())*(1.45 if wis else 1); fq=r.uniform(7.5,11); rx0,rz0=71+o,75+o; ca,sa=math.cos(a),math.sin(a)
    for i in range(n):
        t=(i+1)/n; y=y0+(l-y0)*t; q=t**1.1; side=ss(.5,1.,abs(sa)); rx=rx0+(132*fl)*q+10*ss(.05,.25,t)*abs(sa); rz=rz0+(108*fl)*q*(.55+.45*ss(.1,.6,t))+20*ss(.08,.3,t); wv=amp*min(1,t*1.8)*math.sin(fq*t+A0); G.append(np.array([sa*rx+wv*(.45+.55*abs(ca))+sg_*abs(wv)*.2,y,20-(26+46*side)*ss(.05,.6,t)+ca*rz-abs(wv)*.3]))
    e_=G[-1]; dd=e_-G[-2]; dd/=np.linalg.norm(dd); dd[2]-=.5*fl; G.append(e_+dd*22+np.array([sg_*r.uniform(-4,22),r.uniform(0,14),-r.uniform(0,10)])); return G
def aset(n,a0,j=.5): return [pi+(i/(n-1)-.5)*2*a0 for i in range(n)]
sd=100
for lay,n,a0,l0,l1,w,fl,dk in((3,27,2.00,540,690,34,.62,.84),(8,27,1.90,520,730,29,.90,.95),(13,23,1.80,460,690,24,1.18,1.03)):
    for i,a in enumerate(aset(n,a0)):
        sd+=1; r=np.random.default_rng(sd); e=abs(a-pi)/a0; taba(nagai(a+r.normal(0,.04),lay,l0+(l1-l0)*r.random()*(1-.28*e)+20*(1-e),w*r.uniform(.8,1.2),fl,sd),w*r.uniform(.8,1.2),5.5,lay,dk,sg=20 if lay<5 else 30 if lay<10 else 32,tw=r.normal(0,.5))
for i in range(40): sd+=1; r=np.random.default_rng(sd); a=pi+r.uniform(-1.8,1.8); taba(nagai(a,11+7*r.random(),r.uniform(430,720),8,1.35*r.uniform(.7,1.1),sd,True),r.uniform(4,8),2.6,16,1.08,sg=19); PARTS[-1].hoso=True
# 顔の横の長い束
for s in(1,-1):
    for i,(a,f0,x,l,w) in enumerate([(1.02,.5,54,330,19),(1.20,.5,64,392,22),(.92,.45,64,236,14),(1.36,.45,84,330,18),(1.10,.55,82,420,9),(.98,.5,74,352,7),(1.10,.9,57,296,22),(1.42,.9,70,330,26)]):
        r=np.random.default_rng(900+i*2+(s>0)); G=[onhead(s*a*.55,.12,9),onhead(s*a*.9,.62,10),onhead(s*a,1.10,9),np.array([s*(x+2),112,(54 if i in(0,6) else 48 if i<6 else 34)-22*(a-1)]),np.array([s*(x+1),160,(54 if i in(0,6) else 46)-26*(a-1)]),np.array([s*(x+2),212,52-10*(a-1)]),np.array([s*(x-4+6*r.random()),l-50,66]),np.array([s*(x-10+22*r.random()),l,70])]; taba(push(G,7),w,5,9,1.02-.05*(i%2),sg=28,tw=s*.3)
# 前髪：つむじから額へ。先は目の上でとがる。本人の右へ少し流れる
BG=[(-1.06,172,26,-1),(-.84,146,30,-8),(-.60,122,29,-13),(-.38,108,27,-15),(-.17,131,27,-13),(.03,139,24,-6),(.20,104,25,7),(.42,110,28,13),(.66,126,30,13),(.88,148,28,8),(1.08,172,25,2)]
for L_,(o,wk,dk,dl) in enumerate([(5,1.,.92,0),(10,.60,1.03,-9)]):
    for i,(a,l,w,dx) in enumerate(BG):
        r=np.random.default_rng(500+i+40*L_); a=a+(0 if L_==0 else .10); l=l+dl+r.uniform(-7,7); x=math.sin(a)*74+dx; z=20+math.cos(a)*80+6; G=[onhead(a*.55,.10,o),onhead(a*.85,.50,o+2),onhead(a,.92,o+4),np.array([math.sin(a)*72+dx*.35,66,20+math.cos(a)*(78+o*.5)+3]),np.array([math.sin(a)*72+dx*.7,(66+l)/2+6,20+math.cos(a)*(80+o*.5)+4]),np.array([x,l,z+1])]; taba(push(G,o*.55+2),w*wk,5.2,o,dk,head=True,sg=16,tip=.8)
for i in range(9): r=np.random.default_rng(700+i); a=r.uniform(-.95,.95); G=[onhead(a*.55,.12,13),onhead(a*.85,.5,15),onhead(a,.92,16),np.array([math.sin(a)*74,70,24+math.cos(a)*84]),np.array([math.sin(a)*77-5,r.uniform(112,138),24+math.cos(a)*86])]; taba(push(G,8),4.5,2,15,1.1,head=True,sg=12,tip=.8)
# 耳飾りの鎖
for s in(1,):
    for k in range(9): lathe(f'mimi{k}',[[.1,-2.6],[1.9,-1.4],[1.9,1.4],[.1,2.6]],(s*(70+.6*k),150+k*6.,30),'tetsu',lambda p:wt(len(p),[('head',1.)]),(.95,.95,1.05) if k%3 else(1.1,.9,.55),.9,7)
    lathe('mimiS',[[.1,-7],[2.8,0],[1.6,6],[.1,8]],(s*76,209,30),'tetsu',lambda p:wt(len(p),[('head',1.)]),(.45,.6,1.2),.8,8)

# ───────── まとめ：向き・陰・書き出し
P=np.concatenate([q.p for q in PARTS]); off=np.cumsum([0]+[len(q.p) for q in PARTS]); print('部品',len(PARTS),'髪',HAIR,'点',len(P))
def normals(q):
    f=q.f; a,b,c,d_=[q.p[f[:,i]] for i in range(4)]; n=np.cross(c-a,d_-b); o=np.zeros_like(q.p); 
    for i in range(4): np.add.at(o,f[:,i],n)
    # 縫い目の同じ場所の点は、向きをそろえる
    key=np.round(q.p*20).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); s=np.zeros((inv.max()+1,3)); np.add.at(s,inv,o); o=s[inv]; return o/(np.linalg.norm(o,axis=1)[:,None]+1e-9)
TRI=[];N=[]
# 重い端末と遠くでは、ほつれ毛と細かな小物を描かない。並びの後ろへまわす
HOSO=lambda q:q.name.startswith(('tsume','kou','fusaI','itoN','kanaguP','mimi')) or getattr(q,'hoso',False)
for q,o in zip(PARTS,off):
    q.n=normals(q); q.n[:,1]*=1; N.append(q.n); f=q.f; TRI.append(np.r_[f[:,[0,1,2]],f[:,[0,2,3]]]+o)
# 向きをたしかめる：部品の中心から外を向く面が多い方を表にする（布は両面）
for i,q in enumerate(PARTS):
    rad=q.p-(q.p.mean(0) if q.mid is None else q.mid)
    if (q.n*rad).sum(1).mean()<0: q.n*=-1; N[i]=q.n; TRI[i]=TRI[i][:,[0,2,1]]
    if hasattr(q,'maru'): nn_=q.n*.34+q.maru*.66; N[i]=q.n=nn_/(np.linalg.norm(nn_,axis=1)[:,None]+1e-9)
# 面の並び：[節を半分にした髪][髪のほか][髪][ほつれ毛・細かな小物]。軽い時は前の二つ、ふだんは後ろの三つだけを描く
HARU=lambda q:hasattr(q,'maru') and not HOSO(q)
def hanbun(q,o):
    m=len(q.p)//5; r=list(range(0,m,2)); r+=[m-1] if r[-1]!=m-1 else []; return np.array([t for a,b in zip(r[:-1],r[1:]) for j in range(4) for t in((a*5+j,a*5+j+1,b*5+j+1),(a*5+j,b*5+j+1,b*5+j))])+o
I_=range(len(PARTS)); G_=[[hanbun(PARTS[i],off[i]) for i in I_ if HARU(PARTS[i])],[TRI[i] for i in I_ if not HARU(PARTS[i]) and not HOSO(PARTS[i])],[TRI[i] for i in I_ if HARU(PARTS[i])],[TRI[i] for i in I_ if HOSO(PARTS[i])]]; TRI=np.concatenate([t for g in G_ for t in g]); N=np.concatenate(N); HALF=sum(len(t) for t in G_[0]); CORE=HALF+sum(len(t) for t in G_[1])
keep=np.linalg.norm(np.cross(P[TRI[:,1]]-P[TRI[:,0]],P[TRI[:,2]]-P[TRI[:,0]]),axis=1)>1e-3; HALF,CORE=int(keep[:HALF].sum()),int(keep[:CORE].sum()); TRI=TRI[keep]
BV=BVHTree.FromPolygons([tuple(v) for v in np.r_[P,AP['p']]],[tuple(map(int,t)) for t in np.r_[TRI[HALF:],AP['t']+len(P)]]); k=14; gi=(np.arange(k)+.5)/k; th=np.arccos(1-gi); ph=np.arange(k)*2.39996; D=np.c_[np.sin(th)*np.cos(ph),np.sin(th)*np.sin(ph),np.cos(th)]; ao=np.ones(len(P))
two=np.concatenate([np.full(len(q.p),q.two) for q in PARTS])
for i in range(len(P)):
    n=N[i]; t=np.cross(n,(0,1,0) if abs(n[1])<.9 else (1,0,0)); t/=np.linalg.norm(t)+1e-9; b=np.cross(n,t); o=Vector(P[i]+n*2.2); h=0
    for e in D:
        r=BV.ray_cast(o,Vector(t*e[0]+b*e[1]+n*e[2]),70.)
        if r[0] is not None: h+=1-(r[3]/70)*.8
    ao[i]=1-h/k
ao=np.clip(ao*1.25,0,1)**.8
col=np.concatenate([q.col for q in PARTS]); g=np.concatenate([q.g for q in PARTS]); aoS=np.concatenate([np.full(len(q.p),q.ao) for q in PARTS]); A_=1-(1-(.42+.58*ao))*aoS
uv=np.concatenate([q.uv for q in PARTS]); w=np.concatenate([q.w for q in PARTS]); K=np.concatenate([q.k for q in PARTS]); kd=np.concatenate([np.full(len(q.p),q.kind) for q in PARTS]); phs=np.concatenate([q.ph for q in PARTS]); ed=np.concatenate([getattr(q,'edge',np.full(len(q.p),99.)) for q in PARTS])
G=np.c_[P[:,0]*U,(1200-P[:,1])*U,P[:,2]*U]; nn=np.c_[N[:,0],-N[:,1],N[:,2]]; TRI=TRI[:,[0,2,1]] # 上下を返したので、回りも返す
# 回りと向きをそろえる
fn=np.cross(G[TRI[:,1]]-G[TRI[:,0]],G[TRI[:,2]]-G[TRI[:,0]]); bad=(fn*nn[TRI].mean(1)).sum(1)<0; TRI[bad]=TRI[bad][:,[0,2,1]]
n=len(P); rec=np.zeros(n,np.dtype([('p','<i2',4),('n','i1',4),('uv','<u2',2),('c','u1',4),('b','u1',4),('w','u1',4),('s','u1',4)])); u8=lambda x:np.clip(np.round(np.asarray(x)*255),0,255)
rec['p'][:,:3]=np.round(np.clip(G/2,-1,1)*32767); rec['n'][:,:3]=np.round(nn*127); rec['n'][:,3]=np.round(g*127); rec['uv']=np.round(uv*65535); rec['c'][:,:3]=u8(col/2.2); rec['c'][:,3]=u8(A_); ws=w[:,:,1]/w[:,:,1].sum(1)[:,None]; rec['b']=w[:,:,0]; rec['w']=u8(ws); rec['s'][:,0]=u8(K/1.2); rec['s'][:,1]=kd; rec['s'][:,2]=u8(phs%1); rec['s'][:,3]=u8(np.clip(ed/12,0,1))
# 並び：髪以外 → 髪
hd=json.dumps(dict(v=n,i=int(TRI.size),c=CORE*3,h=HALF*3)).encode(); hd+=b' '*((4-len(hd)%4)%4); body=rec.tobytes()+TRI.astype('<u4' if n>65535 else '<u2').tobytes(); out=struct.pack('<I',len(hd))+hd+zlib.compress(body,9); open(sys.argv[2],'wb').write(out); print('面 ふだん',len(TRI)-HALF,'軽い時',CORE,'重さ',len(out)//1024,'KB','範囲',P.min(0).round(),P.max(0).round())
import re,collections; C=collections.Counter()
for q in PARTS: C[re.sub(r'[-0-9]+','',q.name)]+=len(q.f)*2
print('内訳の面',C.most_common(14))
if len(sys.argv)>3:
    me=bpy.data.meshes.new('mayoi'); me.from_pydata([tuple(v) for v in bl(P)],[],[tuple(map(int,t)) for t in TRI[HALF:]]); bpy.context.scene.collection.objects.link(bpy.data.objects.new('mayoi',me)); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[3])
