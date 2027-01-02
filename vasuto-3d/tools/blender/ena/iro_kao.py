# エナの顔の絵の色だけを、設定画 11番に合わせる（形は描き変えない）：ひとみは深い青みの灰、まつげは濃く、くちびるは淡い珊瑚、ほおにほんのり赤み
# 使い方: python iro_kao.py people/ena.bin people/ena.webp vasuto-tomori/src/ji/ena_iro.webp （元の絵は共用なので、上書きしない）
import sys,json,struct,zlib,numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',d[:4])[0]; h=json.loads(d[4:4+n]); b=zlib.decompress(d[4+n:]); v=h['v']; U=1.72/1200; a=np.frombuffer(b[:v*20],np.uint8).reshape(v,20)
p=np.frombuffer(a[:,:6].tobytes(),'<i2').reshape(v,3)/32767*2/U; p=np.c_[p[:,0],1200-p[:,1],p[:,2]]; kam=(a[:,19]&2)>0; big=v>65535; io=v*20; ni=h['i']*(4 if big else 2); t=np.frombuffer(b[io:io+ni],'<u4' if big else '<u2').reshape(-1,3).astype(int); io+=ni; io+=(4-io%4)%4; uv=np.frombuffer(b[io:io+v*4],'<u2').reshape(v,2)/65535
im=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(np.float32); S=im.shape[0]; out=im.copy(); done=np.zeros((S,S),bool)
EYE=[(-.0221/U,1200-1.549/U),(.0583/U,1200-1.5523/U)]; ER=.0242/U; MO=(.0183/U,1200-1.4948/U); ss=lambda a,b,x:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
c=p[t].mean(1); K=~kam[t].any(1)&(c[:,2]>35)&(c[:,1]>85)&(c[:,1]<190)
for f in t[K]:
    q=uv[f]*S; lo=np.floor(q.min(0)).astype(int)-1; hi=np.ceil(q.max(0)).astype(int)+2
    if (hi-lo).max()>400: continue
    x,y=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1])); x=np.clip(x,0,S-1); y=np.clip(y,0,S-1); A=q[1]-q[0]; B=q[2]-q[0]; D=A[0]*B[1]-A[1]*B[0]
    if abs(D)<1e-6: continue
    X=x+.5-q[0,0]; Y=y+.5-q[0,1]; w1=(X*B[1]-Y*B[0])/D; w2=(A[0]*Y-A[1]*X)/D; k=(w1>-.06)&(w2>-.06)&(w1+w2<1.06)&~done[y,x]
    if not k.any(): continue
    y,x,w1,w2=y[k],x[k],w1[k],w2[k]; P=p[f[0]]+w1[:,None]*(p[f[1]]-p[f[0]])+w2[:,None]*(p[f[2]]-p[f[0]]); C=im[y,x]; L=C.mean(1); sat=C.max(1)-C.min(1); o=C.copy()
    for ex,ey in EYE:
        r=np.hypot((P[:,0]-ex)/ER,(P[:,1]-ey)/(ER*.95)); m=ss(1.02,.80,r)*ss(246,205,L)*(C[:,0]-C[:,2]<34); g=(L/255)**1.9*255; tgt=np.c_[g*.80,g*.90,g*.97]; o=o*(1-m[:,None]*.80)+tgt*m[:,None]*.80 # ひとみ
        m=ss(1.7,1.2,r)*ss(150,90,L); o*=1-.35*m[:,None] # まつげ
        r=np.hypot((P[:,0]-ex-(3 if ex>12 else -3))/15,(P[:,1]-ey-23)/8); o*=1-np.exp(-r*r)[:,None]*np.array([0,.055,.04]) # ほお
    r=np.hypot((P[:,0]-MO[0])/9.5,(P[:,1]-MO[1]-.5)/3.6); m=ss(1.15,.55,r)[:,None]; o=o*(1-m*.62)+o*np.array([.90,.62,.60])*m*.62
    out[y,x]=o; done[y,x]=True
Image.fromarray(np.clip(out,0,255).astype(np.uint8)).save(sys.argv[3],quality=92,method=6); print('直した画素',done.sum())
