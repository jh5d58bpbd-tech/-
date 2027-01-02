# エナの元の体から、古い髪（切り抜きの束と、肩に固まった編み束）だけを外す
# 使い方: python kao.py ena.bin 出力.bin 体.npz ena.webp   出力は面ごとに1ビット（残す面が1）
import sys,json,struct,zlib,collections,numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',d[:4])[0]; h=json.loads(d[4:4+n]); b=zlib.decompress(d[4+n:]); v=h['v']; U=1.72/1200; a=np.frombuffer(b[:v*20],np.uint8).reshape(v,20)
p=np.frombuffer(a[:,:6].tobytes(),'<i2').reshape(v,3)/32767*2/U; p=np.c_[p[:,0],1200-p[:,1],p[:,2]]; kam=(a[:,19]&2)>0; big=v>65535; t=np.frombuffer(b[v*20:v*20+h['i']*(4 if big else 2)],'<u4' if big else '<u2').reshape(-1,3).astype(int)
_,inv=np.unique(np.round(p).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); par=np.arange(inv.max()+1)
def f(x):
    while par[x]!=x: par[x]=par[par[x]]; x=par[x]
    return x
k=~kam[t].any(1)
for q in inv[t[k]]: r=f(q[0]); par[f(q[1])]=r; par[f(q[2])]=r
L=np.array([f(x) for x in inv[t[:,0]]])
for l,c in collections.Counter(L[k].tolist()).items():
    s=k&(L==l); q=p[t[s]].reshape(-1,3); lo,hi=q.min(0),q.max(0)
    if (lo[2]>15 and hi[2]<50 and hi[0]<-50) or (lo[2]>44 and hi[2]<76 and hi[1]<265 and lo[1]>185): k&=~s; print('外した',c,lo.round(),hi.round())
# 頭の下地（藍でぬった丸い型）の、後ろと下の方も外す。代わりは kumi.py の atama
io=v*20+h['i']*(4 if big else 2); io+=(4-io%4)%4; uv=np.frombuffer(b[io:io+v*4],'<u2').reshape(v,2)/65535; im=np.asarray(Image.open(sys.argv[4]).convert('RGB')).astype(int); w=np.array([[2,2,2],[4,1,1],[1,4,1],[1,1,4]])/6; q=(uv[t][None]*w[:,None,:,None]).sum(2); H=im.shape[0]; col=im[np.clip((q[...,1]*H).astype(int),0,H-1),np.clip((q[...,0]*H).astype(int),0,H-1)]; c=p[t].mean(1)
ao=(col[...,2]>col[...,0]+12).mean(0)>=.75; s=k&ao&(a[:,10][t]==2).all(1)&(c[:,1]<185)&((c[:,1]>84)|(c[:,2]<-20))&((c[:,2]<52)|(c[:,1]>150)); s|=k&(a[:,10][t]==2).all(1)&(col.max(2)<62).all(0)&(c[:,1]>95)&(c[:,2]<45); k&=~s; print('外した下地',s.sum())
open(sys.argv[2],'wb').write(np.packbits(k,bitorder='little').tobytes()); print('面',len(t),'残す',k.sum())
np.savez(sys.argv[3],p=p,t=t[k])
