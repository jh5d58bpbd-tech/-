import sys; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/y3')
from lib import *
z=np.load(S+'y3/mesh.npz'); l=np.load(S+'y3/low.npz'); s=l['src']; SC=1.72
P=z['Q'][s]*SC; N=z['N'][s]; N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); aB=z['aB'][s]; lab=z['lab'][s]; w=z['wind'][s]*.8; y=z['Q'][s][:,1]; hem=(lab==2)*np.clip((.60-y)/.10,0,1)*.10; w=np.maximum(w,hem)
M=np.hstack([P,N,l['uv'],aB,w[:,None],(lab==1)[:,None]]).astype(np.float32); open(S+'y3/k.bin','wb').write(M.tobytes()+l['F'].astype(np.uint32).tobytes()); b=json.load(open(S+'y3/bones.json'))['J']; json.dump(dict(nv=len(M),st=M.shape[1],ni=l['F'].size,bind={k:[round(c*SC,4) for c in v] for k,v in b.items()}),open(S+'y3/k.json','w')); print(M.shape,P.min(0),P.max(0))
