import sys,numpy as np; from scipy.spatial import cKDTree
S='/tmp/claude-0/s/068880560709/scratchpad/'; z=np.load(S+'y4/licin.npz'); X0,Pv,Nv,fl_=[z[k] for k in ('X0','Pv','Nv','fl_')]; tr=cKDTree(Pv)
def noise(p,cell,seed):
    q=p/cell+seed; i=np.floor(q).astype(np.int64); f_=q-i; f_=f_*f_*(3-2*f_); o_=0
    for c in range(8):
        k_=np.array([c&1,c>>1&1,c>>2&1]); j=i+k_; h=(j[:,0]*73856093^j[:,1]*19349663^j[:,2]*83492791)&0xffffff; h=(h*2654435761&0xffffffff)/2**32; o_=o_+h*np.prod(np.where(k_,f_,1-f_),1)
    return o_
def lic(cell,step,n_,seed):
    tot=noise(X0,cell,seed); cnt=1.
    for sg in (1,-1):
        p=X0.copy()
        for i in range(n_):
            j=tr.query(p,workers=1)[1]; p=p+fl_[j]*step*sg; e=((p-Pv[j])*Nv[j]).sum(1)[:,None]; p-=Nv[j]*e; w=1-i/(n_+1); tot=tot+noise(p,cell,seed)*w; cnt+=w
    t=tot/cnt; return np.clip((t-t.mean())/t.std()*.25+.5,0,1)
i=int(sys.argv[1]); np.save(S+f'y4/lic{i}.npy',lic(*[(.0016,.00095,16,3.7),(.0046,.0026,14,11.3),(.013,.007,9,5.1)][i]))
