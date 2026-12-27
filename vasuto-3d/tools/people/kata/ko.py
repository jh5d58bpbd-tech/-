import numpy as np,cv2,ctypes,gzip,json,os
S='/tmp/claude-0/s/068880560709/scratchpad/'; D=S+'n9/'; _l=ctypes.CDLL(D+'ras.so')
def raster(P2,Z,F,W,H):
    P2=np.ascontiguousarray(P2,np.float64); Z=np.ascontiguousarray(Z,np.float64); F=np.ascontiguousarray(F,np.int32); fb=np.full((H,W),-1,np.int32); bc=np.zeros((H,W,3),np.float32); zb=np.full((H,W),-1e9,np.float32); v=ctypes.c_void_p
    _l.ras(P2.ctypes.data_as(v),Z.ctypes.data_as(v),F.ctypes.data_as(v),ctypes.c_long(len(F)),W,H,fb.ctypes.data_as(v),bc.ctypes.data_as(v),zb.ctypes.data_as(v)); return fb,bc,zb
def vnorm(P,F):
    n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); N=np.stack([sum(np.bincount(F[:,j],n[:,c],len(P)) for j in range(3)) for c in range(3)],1); return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def mh(sex='female',eth='asian',extra=(),uv=False):
    """MakeHuman の体（CC0）。四角の面のまま返す"""
    b=D+'dl/a/anny/data/mpfb2/'; V=[];Q=[];G=[];g='';UV=[];QT=[]
    for l in open(b+'3dobjs/base.obj'):
        if l[:2]=='v ': V.append([float(t) for t in l.split()[1:4]])
        elif l[:3]=='vt ': UV.append([float(t) for t in l.split()[1:3]])
        elif l[:2]=='g ': g=l[2:].strip()
        elif l[:2]=='f ': Q.append([int(t.split('/')[0])-1 for t in l.split()[1:5]]); G.append(g); QT.append([int(t.split('/')[1])-1 for t in l.split()[1:5]])
    V=np.array(V); T=b+'targets/'
    for n,w in [(f'macrodetails/{eth}-{sex}-young',1),(f'macrodetails/universal-{sex}-young-averagemuscle-averageweight',1),*extra]:
        for l in gzip.open(T+n+'.target.gz','rt'):
            if l[0]=='#' or not l.strip(): continue
            a=l.split(); V[int(a[0])]+=w*np.array([float(t) for t in a[1:4]])
    Q=[q if len(q)==4 else q+[q[-1]] for q in Q]; QT=[q if len(q)==4 else q+[q[-1]] for q in QT]; vt=np.zeros((len(V),2)); vt[np.array(Q).ravel()]=np.array(UV)[np.array(QT).ravel()]
    if uv: return V*.1,np.array(Q),np.array(G),vt
    return V*.1,np.array(Q),np.array(G)
def tmask(n,vt): m=cv2.imread(D+'dl/a/anny/data/mpfb2/textures/mpfb_'+n+'.jpg',0); h,w=m.shape; return m[np.clip(((1-vt[:,1])*h).astype(int),0,h-1),np.clip((vt[:,0]*w).astype(int),0,w-1)]/255.
def cc(V,Q):
    """Catmull-Clark を一回"""
    n=len(V); e=np.sort(np.stack([Q,np.roll(Q,-1,1)],2).reshape(-1,2),1); ue,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.ravel(); cnt=np.bincount(inv); fp=V[Q].mean(1); m=len(ue)
    fi=np.repeat(np.arange(len(Q)),4); es=np.stack([np.bincount(inv,fp[fi,c],m) for c in range(V.shape[1])],1); mid=(V[ue[:,0]]+V[ue[:,1]])/2; bd=cnt!=2; ep=(V[ue[:,0]]+V[ue[:,1]]+es)/4; ep[bd]=mid[bd]
    val=np.bincount(Q.ravel(),minlength=n).clip(1); F_=np.stack([np.bincount(Q.ravel(),np.repeat(fp[:,c],4),n) for c in range(V.shape[1])],1)/val[:,None]; ev=np.bincount(ue.ravel(),minlength=n).clip(1); R=np.stack([np.bincount(ue.ravel(),np.repeat(mid[:,c],2),n) for c in range(V.shape[1])],1)/ev[:,None]
    k=val[:,None]; Vn=(F_+2*R+(k-3)*V)/k; b=np.unique(ue[bd]); be=ue[bd]; s=np.zeros_like(V); c_=np.zeros(n)
    for j in(0,1): np.add.at(s,be[:,j],V[be[:,1-j]]); np.add.at(c_,be[:,j],1)
    Vn[b]=V[b]*.75+s[b]/c_[b][:,None]*.25; un=np.bincount(Q.ravel(),minlength=n)==0; Vn[un]=V[un]
    E=inv.reshape(-1,4)+n; C=np.arange(len(Q))+n+m; Q2=np.concatenate([np.stack([Q[:,j],E[:,j],C,E[:,j-1]],1) for j in range(4)]); return np.vstack([Vn,ep,fp]),Q2
tri=lambda Q:np.vstack([Q[:,[0,1,2]],Q[:,[0,2,3]]])
def compact(V,F): u,i=np.unique(F,return_inverse=True); return V[u],i.reshape(F.shape),u
