# 残す顔の立体だけを、体のデータから取り出す（髪・服は Blender で組み直すので使わない）
# 使い方: python atama.py mayoi.bin 出力.npz   （目盛りは設定画の点。x は本人の左が +、y は上から、z は前が +）
import sys,json,struct,zlib,base64,numpy as np
d=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',d[:4])[0]; h=json.loads(d[4:4+n]); b=zlib.decompress(d[4+n:]); v=h['v']; a=np.frombuffer(b[:v*20],np.uint8).reshape(v,20); U=1.72/1200
p=np.frombuffer(a[:,:6].tobytes(),'<i2').reshape(v,3)/32767*2/U; p=np.c_[p[:,0],1200-p[:,1],p[:,2]]; fl=a[:,19]; kam=(fl&2)>0
i=np.frombuffer(b[v*20:v*20+h['i']*4 if v>65535 else v*20+h['i']*2],'<u4' if v>65535 else '<u2').reshape(-1,3).astype(int)
bone=a[:,10]; print(h['bind'],'髪の面',kam.sum())
ok=~kam&(bone==2)|(~kam&(p[:,1]<236)&(np.abs(p[:,0])<62)); t=i[ok[i].all(1)]; np.savez(sys.argv[2],p=p,t=t); q=p[np.unique(t)]; print(len(q),len(t))
for y in range(-10,240,14):
    s=q[np.abs(q[:,1]-y)<8]
    if len(s): print(y,'x',s[:,0].min().round(),s[:,0].max().round(),'z',s[:,2].min().round(),s[:,2].max().round())
