import sys,cv2,numpy as np; sys.path.insert(0,'.'); from paint import *
c=exr(sys.argv[1]); b,l,a=c['Combined_base'],c['Combined_lit'],c['Combined'][...,3:]

def split(c):
    A=c['Combined'][...,:3]; b,l=np.maximum(c['Combined_base'],0),np.maximum(c['Combined_lit'],0); f=(l+1e-4)/(l+b+2e-4); g=np.log1p(np.maximum(A,0)*4).astype(np.float32); f=np.stack([cv2.medianBlur(f[...,i].astype(np.float32),5) for i in range(3)],2)
    I=cv2.cvtColor(g,cv2.COLOR_RGB2GRAY); R_=9; B=lambda q:cv2.boxFilter(q,-1,(R_,R_)); mI=B(I); vI=B(I*I)-mI*mI+4e-4
    for i in range(3): mp=B(f[...,i]); a=(B(f[...,i]*I)-mp*mI)/vI; f[...,i]=B(a)*I+B(mp-a*mI)
    f=np.clip(f,0,1); return np.maximum(A,0)*(1-f),np.maximum(A,0)*f
b,l=split(c)
x=grade(srgb(tone(b*1.0+l*1.0)),1.08).astype(np.float32); r=float(sys.argv[3]) if len(sys.argv)>3 else 3
k=kuwahara(x,r); k=k*.75+cv2.GaussianBlur(k,(0,0),1)*-.35+k*.6
sky=np.linspace([.05,.09,.27],[.55,.45,.62],x.shape[0])[:,None]; k=k*a+sky*(1-a) if a.min()<1 else k
cv2.imwrite(sys.argv[2],(np.clip(k,0,1)[...,::-1]*255).astype(np.uint8))
