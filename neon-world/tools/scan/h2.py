import sys,heapq,time; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/y3')
from lib import *; import xatlas; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
z=np.load(S+'y3/mesh.npz'); l=np.load(S+'y3/lod0.npz'); keep,F=l['keep'],l['F']; V=z['Q'][keep]; lab=z['lab'][keep]; nf=len(F); K=int(sys.argv[1]); RES=int(sys.argv[2])
p=V[F]; fn=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); ar=np.linalg.norm(fn,axis=1)+1e-14; fn/=ar[:,None]; cen=p.mean(1)
e=np.vstack([F[:,:2],F[:,1:],F[:,[2,0]]]); fi=np.tile(np.arange(nf),3); k=np.sort(e,1); u,inv=np.unique(k,axis=0,return_inverse=True); o=np.argsort(inv.ravel(),kind='stable'); iv=inv.ravel()[o]; f=fi[o]; s=iv[1:]==iv[:-1]; A,B=f[:-1][s],f[1:][s]
adj=[[] for _ in range(nf)]
for a,b in zip(A.tolist(),B.tolist()): adj[a].append(b); adj[b].append(a)
face=np.bincount(lab[F].argmax(1)*0+(lab[F]==1).all(1),minlength=2); skin=(lab[F]==1).all(1)
rng=np.random.default_rng(2); seeds=rng.choice(nf,K,False,p=ar/ar.sum()); t=time.time(); fl=fn.tolist(); cl=cen.tolist(); al=ar.tolist()
for it in range(6):
    if it: 
        pn=np.stack([np.bincount(ch,fn[:,i]*ar,K) for i in range(3)],1); pc=np.stack([np.bincount(ch,cen[:,i]*ar,K) for i in range(3)],1)/np.bincount(ch,ar,K)[:,None].clip(1e-14); pn/=np.linalg.norm(pn,axis=1,keepdims=True)+1e-12
        q=(1-(fn*pn[ch]).sum(1))+np.linalg.norm(cen-pc[ch],axis=1)*4; oo=np.lexsort((q,ch)); first=np.r_[True,ch[oo][1:]!=ch[oo][:-1]]; sd=np.full(K,-1); sd[ch[oo][first]]=oo[first]; seeds=sd
    else: pn=fn[seeds].copy(); pc=cen[seeds].copy()
    ch=np.full(nf,-1).tolist(); h=[]; PN=pn.tolist(); PC=pc.tolist()
    def push(g,c):
        n,m,q,r=fl[g],PN[c],cl[g],PC[c]; d=1-n[0]*m[0]-n[1]*m[1]-n[2]*m[2]; heapq.heappush(h,(d*d+d*.3+(((q[0]-r[0])**2+(q[1]-r[1])**2+(q[2]-r[2])**2)**.5)*3,g,c))
    for c,g in enumerate(seeds.tolist()):
        if g>=0: push(g,c)
    while h:
        d,g,c=heapq.heappop(h)
        if ch[g]>=0: continue
        ch[g]=c
        for b in adj[g]:
            if ch[b]<0: push(b,c)
    ch=np.array(ch); un=ch<0; ch[un]=0
def axes(ch):
    n=ch.max()+1; pn=np.stack([np.bincount(ch,fn[:,i]*ar,n) for i in range(3)],1); return pn/(np.linalg.norm(pn,axis=1,keepdims=True)+1e-12)
def split(ch):
    s=ch[A]==ch[B]; n,c=cc(coo_matrix((np.ones(s.sum()),(A[s],B[s])),shape=(nf,nf))); return c
ch=split(ch)
for r in range(14):
    # 裏返る面を切り出し、小さな切れ端は合うとなりへ入れる
    ax=axes(ch); bad=((fn*ax[ch]).sum(1)<.2)&(r<3); ch=split(np.where(bad,ch+ch.max()+1,ch)); sz=np.bincount(ch); ax=axes(ch); sm=sz[ch]<(12 if r<9 else 8)
    a,b=np.r_[A,B],np.r_[B,A]; m=sm[a]&(ch[a]!=ch[b])&((sz[ch[b]]>sz[ch[a]])|((sz[ch[b]]==sz[ch[a]])&(ch[b]<ch[a]))); a,b=a[m],b[m]; sc=(fn[a]*ax[ch[b]]).sum(1); m=sc>(.25 if r<4 else -2); a,b,sc=a[m],b[m],sc[m]; oo=np.argsort(sc); new=ch.copy(); new[a[oo]]=ch[b[oo]]; ch=split(new)
ax=axes(ch); n=ax.shape[0]; ax[np.linalg.norm(ax,axis=1)<.5]=[0,0,1]; sz=np.bincount(ch); print('charts',n,'small',(sz<4).sum(),'dot pct',np.percentile((fn*ax[ch]).sum(1),[0,1,10,50]),time.time()-t)
key=(F+ch[:,None]*len(V)).ravel(); uk,I=np.unique(key,return_inverse=True); I=I.reshape(-1,3); vi=uk%len(V); vc=uk//len(V)
up=np.where(np.abs(ax[:,[1]])<.9,[[0,1,0]],[[1,0,0]]); tx=np.cross(up,ax); tx/=np.linalg.norm(tx,axis=1,keepdims=True); ty=np.cross(ax,tx); uv=np.stack([(V[vi]*tx[vc]).sum(1),(V[vi]*ty[vc]).sum(1)],1)
# 顔は2.2倍の細かさで貼る
g=np.bincount(ch,skin,n)/sz>.5; big=np.zeros(n,bool); big[g]=1; uv*=np.where(big[vc],2.2,1)[:,None]
G=1024 # 詰め込み用のます目
pts=[None]*n; oo=np.argsort(vc,kind='stable'); spl=np.split(oo,np.cumsum(np.bincount(vc,minlength=n))[:-1]); fs=np.split(np.argsort(ch,kind='stable'),np.cumsum(sz)[:-1])
for c in range(n):
    q=uv[spl[c]]; r=cv2.minAreaRect((q*1000).astype(np.float32)); a=np.radians(r[2]); R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); q=q@R; q-=q.min(0); uv[spl[c]]=q if q[:,0].max()>=q[:,1].max() else q[:,::-1]*[1,1]
ext=np.array([uv[i].max(0) for i in spl]); area=np.array([ar[f].sum()*.5 for f in fs])*np.where(big,2.2**2,1)
def pack(sc):
    occ=np.zeros((G,G),np.uint8); off=np.zeros((n,2)); rot=np.zeros(n,bool)
    for c in np.argsort(-ext.max(1)):
        q=uv[I[fs[c]]]*sc; w,h=np.ceil(ext[c]*sc).astype(int)+3; mk=np.zeros((h,w),np.uint8)
        for tr in (q*16+24).astype(np.int32): cv2.fillConvexPoly(mk,tr,1,shift=4)
        mk=cv2.dilate(mk,np.ones((3,3),np.uint8)); best=None
        for r in (0,1):
            m=mk.T.copy() if r else mk
            if m.shape[0]>G or m.shape[1]>G: continue
            if max(m.shape)<12: 
                H=cv2.boxFilter(occ,-1,m.shape[::-1],normalize=False,anchor=(0,0),borderType=cv2.BORDER_CONSTANT)[:G-m.shape[0]+1,:G-m.shape[1]+1] if occ.any() else np.zeros((G-m.shape[0]+1,G-m.shape[1]+1),np.uint8)
            else: H=cv2.matchTemplate(occ.astype(np.float32),m.astype(np.float32),cv2.TM_CCORR)
            ys,xs=np.where(H<.5)
            if not len(ys): continue
            v=ys+m.shape[0]+xs*.15; i=v.argmin()
            if best is None or v[i]<best[0]: best=(v[i],r,ys[i],xs[i],m)
        if best is None: return None
        _,r,y,x,m=best; occ[y:y+m.shape[0],x:x+m.shape[1]]|=m; off[c]=[x,y]; rot[c]=r
    return off,rot,occ
sc=np.sqrt(G*G*float(sys.argv[3])/area.sum()); r=None
while r is None and time.time()-t<80: r=pack(sc); print('scale',sc,'ok' if r else 'x',time.time()-t); sc*=1 if r else .95
off,rot,occ=r; q=uv*sc+1.5; q=np.where(rot[vc][:,None],q[:,::-1],q)+off[vc]; uv2=q/G; vm=np.arange(len(vi)); I2=I; print('verts',len(vm))
np.savez(S+'y3/low.npz',src=keep[vi],F=I,uv=uv2,ch=ch)
d=np.zeros((1024,1024),np.uint8)
for tr in (uv2[I2.astype(int)]*1024*16).astype(np.int32): 
    a=np.zeros((0,)); cv2.fillConvexPoly(d,tr,200,shift=4)
print('fill',(d>0).mean()); cv2.imwrite(S+'y3/uv.png',d)
