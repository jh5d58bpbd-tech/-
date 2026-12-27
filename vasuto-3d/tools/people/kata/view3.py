from ko import *
def shade(parts,yaw,cy=.86,s=640,W=560,H=1180,cx=0):
    P=np.vstack([p for p,_,_ in parts]); o=0; F=[];col=[]
    for p,f,cc_ in parts: F.append(f+o); col.append(np.tile(np.array(cc_,float),(len(f),1))); o+=len(p)
    F=np.vstack(F); col=np.vstack(col); a=np.radians(yaw); x=P[:,0]*np.cos(a)-P[:,2]*np.sin(a); z=P[:,0]*np.sin(a)+P[:,2]*np.cos(a); Q=np.stack([x,P[:,1],z],1); fb,bc,zb=raster(np.stack([W/2+(x-cx)*s,H/2-(P[:,1]-cy)*s],1),z,F,W,H); n=vnorm(Q,F); m=fb>=0; nn=(n[F[fb[m]]]*bc[m][...,None]).sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; im=np.full((H,W,3),58.); im[m]=col[fb[m]]*(np.clip(nn@[.3,.45,.84],0,1)*.8+.2)[:,None]; return im
def show(parts,out):
    a=np.hstack([shade(parts,y) for y in(0,45,90,180,-45)]); b=np.hstack([shade(parts,y,1.42,1500,560,760) for y in(0,45,90,180,-45)]); cv2.imwrite(out,np.vstack([a,b]).astype(np.uint8))
