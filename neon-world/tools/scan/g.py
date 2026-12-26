import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/y3')
from lib import *; import subprocess, xatlas, time
z=np.load(S+'y3/mesh.npz'); O,Q,N,F,lab=[z[k] for k in ['O','Q','N','F','lab']]; O=O if len(O)==len(Q) else None
u=np.unique(F); mp=np.full(len(Q),-1); mp[u]=np.arange(len(u)); F=mp[F]; keep=u
hd=(lab[keep]==1).astype(np.float32)
# 顔は細かく残すため、減らす計算のあいだだけ大きくする
q=Q[keep].astype(np.float32); face=(lab[keep]==1); at=np.hstack([N[keep],face[:,None]*3.]).astype(np.float32)
def simp(name,V,A,F,w,ts,flags=[],err=.05):
    M=np.hstack([V,A]).astype(np.float32); open(S+f'y3/{name}.bin','wb').write(M.tobytes()+F.astype(np.uint32).tobytes()); json.dump(dict(nv=len(M),st=M.shape[1],ni=F.size,w=w,flags=flags,err=err),open(S+f'y3/{name}.json','w'))
    print(subprocess.run(['node',S+'y3/simp.mjs',S+'y3/'+name,S+'y3/'+name]+[str(t) for t in ts],capture_output=True,text=True)); return [np.fromfile(S+f'y3/{name}_{t}.bin',np.uint32).reshape(-1,3).astype(int) for t in ts]
fm=face[F].all(1); print('face faces',fm.sum())
A=simp('a',q,at,F[~fm],[.02]*3+[.02],[76000],['LockBorder'] if False else [])[0]; B=simp('b',q,at,F[fm],[.02]*3+[0.],[min(5000,int(fm.sum()))],['LockBorder'])[0]
F0=np.vstack([A,B]); u=np.unique(F0); mp=np.full(len(q),-1); mp[u]=np.arange(len(u)); F0=mp[F0]; keep=keep[u]; print('lod0',len(F0),len(keep))
np.savez(S+'y3/lod0.npz',keep=keep,F=F0)
