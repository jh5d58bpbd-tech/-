# Blender で人の髪や小物を組む時の、共通の道具（マヨイの kumi.py から分けた。エナから使う）
# 目盛りは設定画の点：X は本人の左が +、Y は上から下（地面 1200）、Z は前が +
import bpy,sys,json,math,zlib,struct,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
U=1.72/1200; pi=math.pi; R=np.random.default_rng(7)
B=dict(hips=0,spine=1,head=2,armL=3,foreL=4,handL=5,armR=6,foreR=7,handR=8,legL=9,shinL=10,footL=11,legR=12,shinR=13,footR=14,skirt=16,hair=17)
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def tab(T,y): T=np.array(T,float); return np.array([np.interp(y,T[:,0],T[:,c]) for c in range(1,T.shape[1])])
bl=lambda p: np.c_[p[:,0]*U,-p[:,2]*U,(1200-p[:,1])*U]
un=lambda q: np.c_[q[:,0]/U,1200-q[:,2]/U,-q[:,1]/U]
AT={}
def uvat(r,u,v): a=AT[r]; m=3; S=AT['_']; return np.c_[(a[0]+m+np.clip(u,0,1)*(a[2]-a[0]-2*m))/S,(a[1]+m+np.clip(v,0,1)*(a[3]-a[1]-2*m))/S]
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
def dasu(saki,ap,at,blend=None):
    """向き・陰をつけて書き出す。ap, at は、陰を落とす元の体"""
    P=np.concatenate([q.p for q in PARTS]); off=np.cumsum([0]+[len(q.p) for q in PARTS]); print('部品',len(PARTS),'点',len(P))
    def normals(q):
        f=q.f; a,b,c,d_=[q.p[f[:,i]] for i in range(4)]; n=np.cross(c-a,d_-b); o=np.zeros_like(q.p); 
        for i in range(4): np.add.at(o,f[:,i],n)
        # 縫い目の同じ場所の点は、向きをそろえる
        key=np.round(q.p*20).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); s=np.zeros((inv.max()+1,3)); np.add.at(s,inv,o); o=s[inv]; return o/(np.linalg.norm(o,axis=1)[:,None]+1e-9)
    TRI=[];N=[]
    # 重い端末と遠くでは、ほつれ毛と細かな小物を描かない。並びの後ろへまわす
    HOSO=lambda q:getattr(q,'hoso',False)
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
    BV=BVHTree.FromPolygons([tuple(v) for v in np.r_[P,ap]],[tuple(map(int,t)) for t in np.r_[TRI[HALF:],at+len(P)]]); k=14; gi=(np.arange(k)+.5)/k; th=np.arccos(1-gi); ph=np.arange(k)*2.39996; D=np.c_[np.sin(th)*np.cos(ph),np.sin(th)*np.sin(ph),np.cos(th)]; ao=np.ones(len(P))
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
    hd=json.dumps(dict(v=n,i=int(TRI.size),c=CORE*3,h=HALF*3)).encode(); hd+=b' '*((4-len(hd)%4)%4); body=rec.tobytes()+TRI.astype('<u4' if n>65535 else '<u2').tobytes(); out=struct.pack('<I',len(hd))+hd+zlib.compress(body,9); open(saki,'wb').write(out); print('面 ふだん',len(TRI)-HALF,'軽い時',CORE,'重さ',len(out)//1024,'KB','範囲',P.min(0).round(),P.max(0).round())
    import re,collections; C=collections.Counter()
    for q in PARTS: C[re.sub(r'[-0-9]+','',q.name)]+=len(q.f)*2
    print('内訳の面',C.most_common(14))
    if blend:
        me=bpy.data.meshes.new('kumi'); me.from_pydata([tuple(v) for v in bl(P)],[],[tuple(map(int,t)) for t in TRI[HALF:]]); bpy.context.scene.collection.objects.link(bpy.data.objects.new('kumi',me)); bpy.ops.wm.save_as_mainfile(filepath=blend)

