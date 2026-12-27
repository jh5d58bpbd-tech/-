"""顔の立体だけを真正面に近い向きで大きく出し、左右の対称面と目印を測る"""
from g1 import *
Z4=np.load(S+'y4/seg.npz'); lab=Z4['lab']; k=(lab[F]==1).all(1)&(P[F][:,:,1].min(1)>.85); Fk=F[k]; x,y,z,M=faceframe(P); X=np.stack([(x-500)/7500,(500-y)/7500,z],1); n=N@M.T
vi=np.unique(Fk); c=vi[(np.abs(X[vi][:,0])<.05)&(X[vi][:,1]>-.05)&(X[vi][:,1]<.02)]
# 対称面：左右をうつして重なりが最もよい向き（yaw, roll, 横ずれ）
from scipy.spatial import cKDTree; from scipy.optimize import minimize
pts=X[c][::3]; 
def Rm(a,r):
    a,r=np.radians([a,r]); return np.array([[np.cos(r),-np.sin(r),0],[np.sin(r),np.cos(r),0],[0,0,1]])@np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]])
def cost(v):
    q=pts@Rm(v[0],v[1]).T; m=q*[-1,1,1]+[2*v[2]*.01,0,0]; d=cKDTree(q).query(m)[0]; return np.mean(np.minimum(d,.006))
best=min((minimize(cost,[a,0,.5],method='Nelder-Mead',options=dict(maxiter=150,initial_simplex=[[a,0,.5],[a+5,0,.5],[a,4,.5],[a,0,1.0]])) for a in (-20,-8,4,16)),key=lambda r:r.fun); print('yaw,roll,x0',best.x,best.fun)
a,r,x0=best.x; R=Rm(a,r); q=X@R.T; q[:,0]-=x0*.01; nn=n@R.T; np.savez(S+'y4/ff2.npz',R=R@M,x0=x0*.01)
W=1000; s=9000; p=np.stack([q[:,0]*s+W/2,W/2-20-(q[:,1]+.018)*s],1); fb,bc,zb=raster(p,q[:,2],Fk,W,W); m=fb>=0; f=Fk[fb[m]]; b=bc[m][:,:,None]; N_=(nn[f]*b).sum(1); N_/=np.linalg.norm(N_,axis=1,keepdims=True); out=[]
for l in ((0,.75,.6),(-.8,.2,.5)):
    im=np.full((W,W,3),30,np.uint8); im[m]=(np.clip(N_@np.array(l),0,1)**1.3*235+20)[:,None]
    for v in range(0,W,100): cv2.line(im,(v,0),(v,W),(0,110,200) if v!=500 else (0,0,255),1); cv2.line(im,(0,v),(W,v),(0,110,200),1); cv2.putText(im,str(v),(v+2,12),0,.42,(0,255,255),1); cv2.putText(im,str(v),(2,v-3),0,.42,(0,255,255),1)
    out.append(im)
cv2.imwrite(S+'ev/P.jpg',np.hstack(out))
