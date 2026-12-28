from ko import *; from scipy.spatial.distance import cdist
t=np.load(D+'tpl_female_asian.npz'); q=np.load('fit.npz'); X0,X,c0=q['X0'],q['X'],q['c0']; f,fe=t['f'],t['fe']; v,ve=t['v']-c0,t['ve']-c0; att=t['att']
def warp(P,lam=.01):
    k=lambda a,b: np.exp(-cdist(a,b)**2/(2*.014**2))+.6*np.exp(-cdist(a,b)**2/(2*.05**2))
    C=np.linalg.solve(k(X0,X0)+lam*np.eye(468),X-X0); return P+k(P,X0)@C
if __name__=='__main__':
    V,VE=warp(v),warp(ve); np.savez('head0.npz',v=V,f=f,ve=VE,fe=fe,att=att)
    P=np.vstack([V,VE]); F=np.vstack([f,fe+len(V)]); N=vnorm(P,F); o=[]
    def shot(R,s,T,W,H):
        p=s*P@R.T+T; n=N@R.T; fb,bc,zb=raster(np.stack([p[:,0],-p[:,1]],1),p[:,2],F,W,H); m=fb>=0; nn=(n[F[fb[m]]]*bc[m][...,None]).sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); im=np.zeros((H,W,3)); im[:]=50; sh=np.clip(nn@np.array([.3,.45,.84]),0,1)*.8+.15; im[m]=np.where((fb[m]>=len(f))[:,None],np.array([240,240,240.]),np.array([160,180,220.]))*sh[:,None]; return im.astype(np.uint8),m
    for i,(n,a) in enumerate((('front',cv2.imread(S+'n9/R00_0.png')),('close',cv2.imread('close.png')))):
        im,m=shot(q[f'R{i}'],q[f's{i}'],q[f'T{i}'],a.shape[1],a.shape[0]); mix=cv2.addWeighted(a,.5,im,.5,0); L=np.load(f'lm_{n}.npy'); c=L.mean(0)[:2].astype(int); r=int(np.ptp(L[:,1])*.85); c[1]-=r//8; cr=lambda z: cv2.resize(cv2.copyMakeBorder(z,r,r,r,r,cv2.BORDER_CONSTANT)[c[1]:c[1]+2*r,c[0]:c[0]+2*r],(520,520),interpolation=cv2.INTER_CUBIC); o+=[cr(a),cr(im),cr(mix)]
    from scipy.spatial.transform import Rotation as Ro
    s=1700; b=[shot(Ro.from_euler('y',d,degrees=True).as_matrix(),s,np.array([260,-240,0.]),520,520)[0] for d in(0,-45,-90)]
    cv2.imwrite(S+'ev/P.jpg',np.vstack([np.hstack(o[:3]),np.hstack(o[3:]),np.hstack(b)]))
