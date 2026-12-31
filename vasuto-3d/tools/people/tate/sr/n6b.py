import cv2,numpy as np
u=cv2.imread('n6.png'); c=cv2.imread('../t4/c6_f.png',-1); lab=cv2.cvtColor(u,cv2.COLOR_BGR2LAB).astype(int); m=np.linalg.norm(lab-np.median(lab[:40].reshape(-1,3),0),axis=2)>16; m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5))); n,l,st,_=cv2.connectedComponentsWithStats(m); m=(l==1+st[1:,4].argmax()).astype(np.uint8)
ys,xs=np.where(m); yt=np.percentile(ys,.02); body=m[:int(yt)+1900]; print(ys.min(),ys.max(),xs.min(),xs.max())
s=1195/(ys.max()-yt); cx=np.median(xs[(ys<yt+400)]); M=np.float32([[s,0,500-cx*s],[0,s,3-yt*s]])
g=lambda im:cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),3)
a0=c[...,:3].copy(); a0[c[...,3]<128]=(240,243,247); w=cv2.warpAffine(u,M,(1000,1200),borderValue=(240,243,247)); 
W=np.float32([[1,0,0],[0,1,0]]); msk=np.zeros((1200,1000),np.uint8); msk[165:1190,330:680]=255; cv2.fillPoly(msk,[np.int32([(290,480),(400,600),(440,620),(560,1165),(515,1165),(330,705)])],0)
try: e,W=cv2.findTransformECC(g(a0),g(w),W,cv2.MOTION_AFFINE,(3,200,1e-5),msk,5); print(e)
except cv2.error as x: print(x)
A=np.vstack([W,[0,0,1]]); Mf=(np.linalg.inv(A)@np.vstack([M,[0,0,1]]))[:2]; r=cv2.warpAffine(u,Mf,(1000,1200),flags=cv2.INTER_AREA,borderValue=(250,250,250)); al=cv2.warpAffine(m*255,Mf,(1000,1200)); S=np.diag([2.,2.,1.]); r2=cv2.warpAffine(u,(S@np.vstack([Mf,[0,0,1]]))[:2],(2000,2400),flags=cv2.INTER_CUBIC,borderValue=(250,250,250)); a2=cv2.warpAffine(m*255,(S@np.vstack([Mf,[0,0,1]]))[:2],(2000,2400)); cv2.imwrite('../t4/ban6_f.png',np.dstack([r2,a2]))
o=[a0,r,(a0*.5+r*.5).astype(np.uint8)]; [cv2.line(q,(0,t),(1000,t),(0,0,255) if t%100==0 else (0,170,0),1) for q in o for t in range(0,1200,50)]; [cv2.line(q,(t,0),(t,1200),(0,0,255) if t%100==0 else (0,170,0),1) for q in o for t in range(0,1000,50)]; cv2.imwrite('../ev/n6.jpg',np.hstack([q[:,270:730] for q in o]))
