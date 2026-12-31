# 髪の束。頭のまわりの角度と高さで道すじを決め、髪と顔の表にそわせて、先の細い束を植える
import numpy as np
from scipy.ndimage import gaussian_filter
class Kami:
    def __init__(s,clouds,cx,zc,Y,u):
        s.cx,s.zc,s.Y,s.u=cx,zc,Y,u; s.y0,s.y1=Y(250),Y(-10); s.A,s.B=72,66; R=np.zeros((s.B,s.A))
        for p in clouds:
            th=np.arctan2(p[:,0]-cx,p[:,2]-zc); r=np.hypot(p[:,0]-cx,p[:,2]-zc); a=((th/(2*np.pi)+.5)*s.A).astype(int)%s.A; b=((p[:,1]-s.y0)/(s.y1-s.y0)*s.B).astype(int); k=(b>=0)&(b<s.B); np.maximum.at(R,(b[k],a[k]),r[k])
        for _ in range(12): q=np.maximum.reduce([np.roll(R,1,1),np.roll(R,-1,1),R]); R=np.where(R<.02,q,R)
        s.R=gaussian_filter(R,(1.2,1.2),mode=('nearest','wrap'))
    def r(s,th,y):
        a=(th/(2*np.pi)+.5)*s.A-.5; b=np.clip((y-s.y0)/(s.y1-s.y0)*s.B-.5,0,s.B-1.001); a0=np.floor(a).astype(int); b0=np.floor(b).astype(int); fa,fb=a-a0,b-b0; g=lambda i,j:s.R[np.clip(i,0,s.B-1),j%s.A]
        return (g(b0,a0)*(1-fa)+g(b0,a0+1)*fa)*(1-fb)+(g(b0+1,a0)*(1-fa)+g(b0+1,a0+1)*fa)*fb
    def fusa(s,L,rot=0):
        # L: (角度0, 高さ0, 角度1, 高さ1, 幅px, 浮き, はね, 曲がり)。角度は度で、0 が正面、正が絵の右
        V,F,A=[],[],[]; o=0; N,M=9,6; rg=np.random.default_rng(5)
        for a0,y0,a1,y1,w,off,flip,bend in L:
            t=np.linspace(0,1,N); e=t*t*(3-2*t)*.6+t*.4; th=np.radians(a0+(a1-a0)*e+bend*np.sin(np.pi*t)); yy=s.Y(y0+(y1-y0)*t); y=np.asarray(yy,float)
            r=s.r(th,np.maximum(y,s.Y(178))); r=np.maximum(r,np.r_[r[:1],r[:-1]]*.985)+(off*(np.clip(t*3.2,0,1)*1.35-.35)+flip*t**2.4)*s.u
            C=np.stack([s.cx+r*np.sin(th),y,s.zc+r*np.cos(th)],1); C[1:-1]=(C[:-2]+C[1:-1]*2+C[2:])/4; T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9
            O=np.stack([np.sin(th),np.zeros(N)+.12,np.cos(th)],1); S=np.cross(T,O); S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9; O=np.cross(S,T); W=w*s.u*.5*np.interp(t,[0,.18,.42,.75,1],[.55,.9,1.,.66,.02]); H=np.maximum(W*.5,.0012)
            for i in range(N):
                for j in range(M): g=j/M*2*np.pi; V.append(C[i]+S[i]*W[i]*np.cos(g)+O[i]*H[i]*(np.sin(g) if np.sin(g)>0 else .55*np.sin(g))); A.append((t[i],np.cos(g)*.5+.5,rg_:=0))
            sh=rg.uniform(-1,1); 
            for q in range(N*M): A[-1-q]=(A[-1-q][0],A[-1-q][1],sh)
            for i in range(N-1):
                for j in range(M): a=o+i*M+j; b=o+i*M+(j+1)%M; F+= [(a,b,a+M),(b,b+M,a+M)]
            o+=N*M
        V,F,A=np.array(V),np.array(F),np.array(A); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); m=V[F].mean(1)
        k=np.arange(len(F))//(2*M*(N-1)); c=np.array([m[k==i].mean(0) for i in range(k.max()+1)])
        if ((m-c[k])*n).sum()<0: F=F[:,::-1]
        return V,F,A
def ito(L,X,Y,ZZ,u):
    # 道すじで決める束。L: (元, 曲がり, 先, 幅)。点は設定画の (前の横, 高さ, 横の奥行き)
    V,F,A=[],[],[]; o=0; N,M=10,6; rg=np.random.default_rng(9)
    for p0,p1,p2,w,*m_ in L:
        t=np.linspace(0,1,N)[:,None]; Q=(1-t)**2*np.array(p0,float)+2*(1-t)*t*np.array(p1,float)+t*t*np.array(p2,float); C=np.stack([X(Q[:,0]),Y(Q[:,1]),ZZ(Q[:,2])],1); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9
        S=np.cross(T,np.array([.25,.1,.96])); S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9; O=np.cross(S,T); W=w*u*.5*np.interp(t[:,0],[0,.2,.5,.8,1],[.6,.95,1.,.6,.02]); H=np.maximum(W*.6,.001); sh=rg.uniform(-1,1)
        if m_: sh=9.; W=np.full(N,w*u*.5); H=W
        if m_ and m_[0]==2: # 飾り布。横から見て広い、うすい帯
            sh=19.; e_=t[:,0]; S=np.cross(T,np.array([1.,.12*sh/19,.1])); S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9; C=C+S*(np.sin(e_*7+p2[1])*4*u*e_)[:,None]; C[:,0]+=np.sin(e_*6+p2[1]*.7)*5*u*e_; O=np.cross(S,T); W=w*u*.5*np.interp(e_,[0,.12,.6,.9,1],[.45,.8,1.,.85,.25]); H=np.full(N,.0022)
        for i in range(N):
            for j in range(M): g=j/M*2*np.pi; V.append(C[i]+S[i]*W[i]*np.cos(g)+O[i]*H[i]*np.sin(g)); A.append((t[i,0],np.cos(g)*.5+.5,sh))
        for i in range(N-1):
            for j in range(M): a=o+i*M+j; b=o+i*M+(j+1)%M; F+=[(a,b,a+M),(b,b+M,a+M)]
        o+=N*M
    V,F,A=np.array(V),np.array(F),np.array(A); n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); m=V[F].mean(1); k=np.arange(len(F))//(2*M*(N-1)); c=np.array([m[k==i].mean(0) for i in range(k.max()+1)]); fl=np.bincount(k,((m-c[k])*n).sum(1))<0; F=np.where(fl[k][:,None],F[:,::-1],F); return V,F,A
def iro(A,co):
    # co: (影, 地, 光) BGR。根もとは影、上の三分の一に天使の輪、筋を入れる
    t,x,sh=A.T; d,b,l=[np.array(q,float) for q in co]; st=.5+.5*np.sin(x*17+sh*9+np.sin(t*5+sh*4)*1.1); k=np.clip(t/.22,0,1); c=d+(b-d)*k[:,None]; g=np.exp(-((t-.36-.05*sh)/.10)**2)*(.35+.65*st)*np.exp(-((x-.5)/.36)**2); c=c*(1+.10*sh)[:,None]*(.80+.30*st)[:,None]; c=c+(l-c)*(.75*g)[:,None]; return c*(1-.22*np.abs(x*2-1)**3)[:,None]
def holes(f):
    # ふちの輪をさがす（口と目の切れ目）
    e={}; 
    for a,b,c in f:
        for i,j in((a,b),(b,c),(c,a)): e[(i,j)]=e.get((i,j),0)+1
    nx={}
    for (i,j) in e:
        if (j,i) not in e: nx[j]=i
    L=[]; done=set()
    for s in list(nx):
        if s in done: continue
        q=[s]; done.add(s); t=nx.get(s)
        while t is not None and t!=s and t not in done: q.append(t); done.add(t); t=nx.get(t)
        if t==s: L.append(q)
    return L
