import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/y3')
from lib import *; from multiprocessing import Pool
z=np.load(S+'y3/mesh.npz'); Q,F,N=z['Q'],z['F'],z['N']; n=48
i=np.arange(n)+.5; y=1-2*i/n; r=np.sqrt(1-y*y); t=i*2.39996; D=np.stack([r*np.cos(t),y,r*np.sin(t)],1); D=D[D[:,1]>-.55]
def f(d):
    a=np.cross([0,1,.01],d); a/=np.linalg.norm(a); b=np.cross(d,a); W=640; s=600; c=Q-[0,.5,0]; p=np.stack([W/2+c@a*s,W/2+c@b*s],1); zz=c@d; _,_,zb=raster(p,zz,F,W,W); g=np.clip(p.astype(int),0,W-1); w=np.clip(N@d,0,1)*(1+.5*d[1]); return w,w*(zb[g[:,1],g[:,0]]<zz+.012)
with Pool(4) as P: R=P.map(f,D)
ao=sum(r[1] for r in R)/(sum(r[0] for r in R)+1e-6); np.save(S+'y3/ao.npy',ao); print(np.percentile(ao,[5,25,50,75,95]))
