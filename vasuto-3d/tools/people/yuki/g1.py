import sys; sys.path[:0]=['/tmp/claude-0/s/068880560709/scratchpad/y3','/tmp/claude-0/s/068880560709/scratchpad']
from lib import *; from shp import rnd
Z=np.load(S+'y3/seg.npz'); P,N,C,F=[Z[k] for k in 'PNCF']
def ff(P,N,F,C,ext=0,W=1000):
    x,y,z,M=faceframe(P); a=np.radians(ext); R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]); q=np.stack([(x-500)/7500,(500-y)/7500,z],1)@R.T; n=N@M.T@R.T
    p=np.stack([q[:,0]*5200+W/2,W/2-q[:,1]*5200],1); fb,bc,_=raster(p,q[:,2],F,W,W); m=fb>=0; f=F[fb[m]]; b=bc[m][:,:,None]; nn=(n[f]*b).sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; l=np.clip(nn@np.array([-.45,.5,.74]),0,1)*.75+.25; im=np.full((W,W,3),30,np.uint8); im[m]=np.clip((C[f]*b).sum(1)*l[:,None],0,255); return im
if __name__=='__main__':
    k=P[F][:,:,1].min(1)>.74; r=[]
    for e in (0,75):
        im=ff(P,N,F[k],np.full((len(P),3),210.),e)
        for v in range(100,1000,100):
            u=int((v-500)/7500*5200+500); cv2.line(im,(u,0),(u,999),(0,110,200) if e==0 else (90,60,60),1); cv2.line(im,(0,u),(999,u),(0,110,200),1); cv2.putText(im,str(v),(2,u-3),0,.4,(0,255,255),1); cv2.putText(im,str(v),(u+2,12),0,.4,(0,255,255),1)
        r.append(im)
    cv2.imwrite(S+'ev/P.jpg',np.hstack(r)); print(P.shape,F.shape,k.sum())
