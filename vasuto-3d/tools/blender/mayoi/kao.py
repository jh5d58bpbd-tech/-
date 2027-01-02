# 元の体のうち、ゲームに残す顔と首の面の番号を選ぶ。頭に塗られた青い髪の下地は、絵の色を見て外す
# 使い方: python kao.py mayoi.bin mayoi.webp 出力.bin   出力は面ごとに1ビット（元の並び順）
import sys,json,struct,zlib,numpy as np
from PIL import Image
d=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',d[:4])[0]; h=json.loads(d[4:4+n]); b=zlib.decompress(d[4+n:]); v=h['v']; U=1.72/1200; a=np.frombuffer(b[:v*20],np.uint8).reshape(v,20)
p=np.frombuffer(a[:,:6].tobytes(),'<i2').reshape(v,3)/32767*2/U; p=np.c_[p[:,0],1200-p[:,1],p[:,2]]; bone,kam=a[:,10],(a[:,19]&2)>0
big=v>65535; io=v*20; ni=h['i']*(4 if big else 2); t=np.frombuffer(b[io:io+ni],'<u4' if big else '<u2').reshape(-1,3).astype(int); io+=ni; io+=(4-io%4)%4; uv=np.frombuffer(b[io:io+v*4],'<u2').reshape(v,2)/65535
ok=~kam&((bone==2)|((p[:,1]<236)&(np.abs(p[:,0])<62))); c=p[t].mean(1); k=ok[t].all(1)&((c[:,2]>0)|(c[:,1]>178))
im=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int); w=np.array([[2,2,2],[4,1,1],[1,4,1],[1,1,4]])/6; q=(uv[t][None]*w[:,None,:,None]).sum(2); H=im.shape[0]; col=im[np.clip((q[...,1]*H).astype(int),0,H-1),np.clip((q[...,0]*H).astype(int),0,H-1)]
blue=(col[...,2]>col[...,0]+8).mean(0)>=.75; k&=~(blue&(c[:,1]>58)&(c[:,1]<178)&((np.abs(c[:,0])>30)|(c[:,1]<95))); k&=(c[:,1]<212)|(np.abs(c[:,0])<40); open(sys.argv[3],'wb').write(np.packbits(k,bitorder='little').tobytes()); print('面',len(t),'残す',k.sum(),'外した青',(ok[t].all(1)&blue).sum())
