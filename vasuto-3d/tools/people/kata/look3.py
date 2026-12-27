import sys; from ko import *
k=sys.argv[1]; mode=sys.argv[2] if len(sys.argv)>2 else 'full'; z=np.load(D+f'low_{k}.npz'); P,F,uv,N=z['P'],z['F'],z['uv'],z['N']; tx=cv2.imread(D+f'col_{k}.png').astype(np.float32); R=tx.shape[0]; lz=np.load(D+f'lab_{k}.npz'); C=lz['C']; u=1.72/2400
s,cy,W,H,ys=(640,.86,520,1160,(0,45,90,135,180,225,270,315)) if mode=='full' else (float(sys.argv[4]) if len(sys.argv)>4 else 1900,float(sys.argv[3]) if len(sys.argv)>3 else 1.5,700,700,(0,45,90,135,180,225,270,315))
o=[]
for yw in ys:
    a=np.radians(yw); x=P[:,0]*np.cos(a)-P[:,2]*np.sin(a); zz=P[:,0]*np.sin(a)+P[:,2]*np.cos(a); nz=N[:,0]*np.sin(a)+N[:,2]*np.cos(a); fb,bc,zb=raster(np.stack([W/2+x*s,H/2-(P[:,1]-cy)*s],1),zz,F,W,H); m=fb>=0; t=(uv[F[fb[m]]]*bc[m][...,None]).sum(1)*R-.5; n=len(t); q=np.concatenate([cv2.remap(tx,t[i:i+30000,0].astype(np.float32).reshape(-1,1),t[i:i+30000,1].astype(np.float32).reshape(-1,1),cv2.INTER_LINEAR).reshape(-1,3) for i in range(0,n,30000)]); im=np.full((H,W,3),(60.,40.,60.)); im[m]=q; o.append(im)
def ill(v):
    a=cv2.imread(f'{D}W{k}_{v}.png',-1); al=a[...,3:]/255.; b=a[...,:3]*al+np.array([60,40,60])*(1-al); f=s*u; return cv2.warpAffine(b,np.float32([[f,0,W/2-C[v]*f],[0,f,H/2-(2400-cy/u)*f]]),(W,H),flags=cv2.INTER_AREA,borderValue=(60,40,60))
if mode=='full': cv2.imwrite(S+'ev/P.jpg',np.hstack([ill(0),o[0],o[1],ill(3),o[2],o[4],ill(2)]))
else: cv2.imwrite(S+'ev/P.jpg',np.vstack([np.hstack([ill(0),o[0],o[1],o[2],ill(3)]),np.hstack([ill(2),o[4],o[7],o[6],ill(1)])]))
