# 全員の顔を、骨を動かす前の形のまま正面から描き、1cmの目盛りを入れる
import sys; sys.path.insert(0,'n9'); from ko import *; import json,zlib,struct,cv2
H='/home/user/-/vasuto-3d/src/people/'
def load(i):
    b=open(H+i+'.bin','rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); d=zlib.decompress(b[4+n:]); v=h['v']; q=np.frombuffer(d[:v*20],np.uint8).reshape(v,20); P=np.frombuffer(q[:,:6].tobytes(),'<i2').reshape(-1,3)/32767*2; w=4 if v>65535 else 2; F=np.frombuffer(d[v*20:v*20+h['i']*w],'<u%d'%w).reshape(-1,3).astype(int); io=v*20+h['i']*w; io+=(4-io%4)%4; T=np.frombuffer(d[io:io+v*4],'<u2').reshape(-1,2)/65535; hc=(q[:,19]&2)>0; return h,P,F,T,hc
if __name__=='__main__':
    o=[]
    for i in sys.argv[2:]:
        h,P,F,T,hc=load(i); F=F[~hc[F[:,0]]]; tx=cv2.imread(H+i+'.webp'); y0=h['bind']['head'][1]+(.10 if i not in('moku','cat') else .16); x0=0. ; s=2400 if i not in('moku','cat') else 1500
        # 前にかぶさる髪をさけるため、いちばん手前だけを描く
        fb,bc,_=raster(np.stack([(P[:,0]-x0)*s+280,280-(P[:,1]-y0)*s],1),P[:,2],F,560,560); m=fb>=0; f=F[np.maximum(fb,0)]; t=(T[f]*bc[...,None]).sum(2)*[tx.shape[1],tx.shape[0]]-.5; im=cv2.remap(tx,t[...,0].astype(np.float32),t[...,1].astype(np.float32),1); im[~m]=(90,60,90); np.save(f'ev/Z_{i}.npy',(P[f][...,2]*bc).sum(2))
        for c in range(-12,13):
            x=int(280+c*.01*s); y=int(280+c*.01*s); 
            if 0<x<560: cv2.line(im,(x,0),(x,560),(0,0,255) if c%5==0 else (120,120,120),1); cv2.putText(im,str(c),(x+1,10),0,.36,(0,255,255),1)
            if 0<y<560: cv2.line(im,(0,y),(560,y),(0,0,255) if c%5==0 else (120,120,120),1); cv2.putText(im,f'{y0-c*.01:.2f}',(0,y),0,.36,(0,255,255),1)
        cv2.putText(im,i,(480,20),0,.7,(0,255,0),2); o.append(im)
    n=4; o+=[np.zeros_like(o[0])]*((-len(o))%n); cv2.imwrite(sys.argv[1],np.vstack([np.hstack(o[a:a+n]) for a in range(0,len(o),n)]))
