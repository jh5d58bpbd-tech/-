from yomi import *
import sys
f=sys.argv[1]; h,q,F,uv=yomu(f+'.bin'); tx=cv2.imread(sys.argv[2] if len(sys.argv)>2 else f+'.webp'); P=q['p']/32767*2; z=q['z'][F[:,0]]==0; F=F[z]; u=1.72/1200
def ren(v,x0,y0,w,s): # 前f/後b/横 の一部を拡大
    a={'f':0,'b':180,'l':90,'r':-90}[v]*np.pi/180; x=P[:,0]*np.cos(a)-P[:,2]*np.sin(a); d=P[:,0]*np.sin(a)+P[:,2]*np.cos(a); n=int(w*s); fb,bc,_=raster(np.stack([(500+x/u-x0)*s,(1200-P[:,1]/u-y0)*s],1),d,F,n,n); m=fb>=0; t=((uv[F[fb[m]]]*bc[m][...,None]).sum(1)*2048-.5).astype(np.float32); o=np.full((n,n,3),110,np.uint8); o[m]=np.concatenate([cv2.remap(tx,t[j:j+30000,:1],t[j:j+30000,1:],1).reshape(-1,3) for j in range(0,len(t),30000)]); return o
if __name__=='__main__':
    o=[('f',210,540,180,5),('f',600,540,180,5),('f',440,200,180,5),('b',190,540,180,5),('b',610,540,180,5),('l',380,600,180,5)]; r=[ren(*k) for k in o]; cv2.imwrite('../ev/w15.jpg',np.vstack([np.hstack(r[:3]),np.hstack(r[3:])]))
