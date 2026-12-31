# コノハの体の正面の4倍を台紙に合わせ、色を元の絵にもどす → I3_f_tai.png
import cv2,numpy as np
a=cv2.imread('o3f.png'); c=cv2.imread('../t4/c3_f.png')[...,:3]; sf=cv2.SIFT_create(6000); a2=cv2.resize(a,None,fx=.4,fy=.4,interpolation=cv2.INTER_AREA)
k1,d1=sf.detectAndCompute(a2,None); k2,d2=sf.detectAndCompute(c,None); g=[m for m,n in cv2.BFMatcher().knnMatch(d1,d2,k=2) if m.distance<.7*n.distance]
M,i=cv2.estimateAffinePartial2D(np.float32([k1[m.queryIdx].pt for m in g])/.4,np.float32([k2[m.trainIdx].pt for m in g]),ransacReprojThreshold=2); print(len(g),int(i.sum()),M)
M4=M*4; M4[1,2]+=160; H=cv2.warpAffine(a,M4,(4000,4960),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
s=cv2.resize(H,(1000,1240),interpolation=cv2.INTER_AREA).astype(np.float32)[40:]; d=cv2.GaussianBlur(c.astype(np.float32)-s,(0,0),5); d=cv2.resize(cv2.copyMakeBorder(d,40,0,0,0,cv2.BORDER_REPLICATE),(4000,4960)); cv2.imwrite('I3_f_tai.png',np.clip(H+d,0,255).astype(np.uint8))
