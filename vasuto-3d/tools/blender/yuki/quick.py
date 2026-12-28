# 髪の形の簡易表示：設定画の四方向と並べる
from ko import *; h=np.load('yuki_head.npz'); z=np.load('kami.npz'); H,col=z['H'],z['col']; q=np.load(D+'low_00.npz'); nm=[str(a) for a in q['names']]; K=~np.isin(q['part'],[nm.index('head'),nm.index('hair')]); Fb=q['F'][K[q['F']].all(1)]; tx=cv2.imread(D+'col_00.png'); ts=tx.shape[0]; cb=tx[(q['uv'][:,1]*ts).astype(int).clip(0,ts-1),(q['uv'][:,0]*ts).astype(int).clip(0,ts-1)]
V,f=h['v'],h['f']; yk=V[:,1]>1.44; f=f[yk[f].all(1)]; P=np.vstack([q['P'],V]); F=np.vstack([Fb,f+len(q['P'])]); C=np.vstack([cb,(lambda t: t[((1-h['uv'][:,1])*2048).astype(int).clip(0,2047),(h['uv'][:,0]*2048).astype(int).clip(0,2047)])(cv2.imread('skin.png'))]); N=vnorm(P,F); sel=slice(None,None,2); o=[]; cx=[1000,900,850,800]
def view(deg,Y0,Y1,sc,ref=None):
    a=np.radians(-deg); R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]); Hh=int((Y1-Y0)*sc); W=int(Hh*.92); p=P@R.T; n=N@R.T; pr=lambda p: np.stack([W/2+p[...,0]*sc,(Y1-p[...,1])*sc],-1); fb,bc,zb=raster(pr(p),p[:,2],F,W,Hh); m=fb>=0; im=np.full((Hh,W,3),45.); sh=np.clip((n[F[fb[m]]]*bc[m][...,None]).sum(1)@np.array([.3,.5,.8]),0,1)*.6+.5; im[m]=(C[F[fb[m]]]*bc[m][...,None]).sum(1)*sh[:,None]
    h_=H[sel]@R.T; c_=col[sel]; t=np.gradient(h_,axis=1); t/=np.linalg.norm(t,axis=2,keepdims=True)+1e-9; spec=np.sqrt(np.clip(1-(t@np.array([.2,.5,.8]))**2,0,1)); A=pr(h_); zz=(h_[:,1:,2]+h_[:,:-1,2])/2; c=(c_**.4545*255)*(.45+.5*spec[...,None]**4); i,j=np.unravel_index(np.argsort(zz,axis=None),zz.shape); xm=((A[i,j]+A[i,j+1])/2); xi,yi=xm[:,0].astype(int),xm[:,1].astype(int); ok=(xi>=0)&(xi<W)&(yi>=0)&(yi<Hh); i,j,xi,yi=i[ok],j[ok],xi[ok],yi[ok]; v=zz[i,j]>zb[yi,xi]-.004; i,j=i[v],j[v]; im=im.clip(0,255).astype(np.uint8)
    z0,z1=zz.min(),zz.max(); a0=np.round(A[i,j]*8).astype(int); a1=np.round(A[i,j+1]*8).astype(int); cc=(c[i,j]*(.6+.4*((zz[i,j]-z0)/(z1-z0)))[:,None])[:,::-1]
    for x,y,k in zip(a0.tolist(),a1.tolist(),cc.tolist()): cv2.line(im,x,y,k,1,cv2.LINE_AA,3)
    if ref is not None: r=cv2.imread(D+f'R00_{ref}.png'); u=1.72/2400; Mt=np.float32([[u*sc,0,W/2-cx[ref]*u*sc],[0,u*sc,(Y1-1.72)*sc]]); im=np.vstack([cv2.warpAffine(r,Mt,(W,Hh),flags=cv2.INTER_AREA),im])
    return im
import sys
if 'face' in sys.argv: cv2.imwrite(S+'ev/P.jpg',np.hstack([view(d_,1.38,1.76,1900,r_) for d_,r_ in((0,0),(90,1),(-90,3))]))
else: cv2.imwrite(S+'ev/P.jpg',np.hstack([view(d_,.82,1.78,640,r_) for d_,r_ in((0,0),(90,1),(180,2),(-90,3))]))
