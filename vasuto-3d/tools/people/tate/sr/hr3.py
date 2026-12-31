# コノハ：頭の正面は新しい設定画、横と後ろは前の設定画の4倍を、台紙へ合わせる → H3_*.png
import cv2,numpy as np
from up import up
def place(img,M): # M: 画素→単位
    return cv2.warpAffine(img,np.float32([[M[0,0]*4,M[0,1]*4,M[0,2]*4],[M[1,0]*4,M[1,1]*4,(M[1,2]+40)*4]]),(4000,4960),flags=cv2.INTER_CUBIC,borderValue=(250,250,250))
sf=cv2.SIFT_create(6000); O={}
for v in 'sb':
    a=cv2.imread(f'o3{v}.png'); c=cv2.imread(f'../t4/c3_{v}.png'); a2=cv2.resize(a,None,fx=.4,fy=.4,interpolation=cv2.INTER_AREA); k1,d1=sf.detectAndCompute(a2,None); k2,d2=sf.detectAndCompute(c,None); g=[m for m,n in cv2.BFMatcher().knnMatch(d1,d2,k=2) if m.distance<.7*n.distance]; M,i=cv2.estimateAffinePartial2D(np.float32([k1[m.queryIdx].pt for m in g])/.4,np.float32([k2[m.trainIdx].pt for m in g]),ransacReprojThreshold=2); print(v,len(g),int(i.sum()),M); O[v]=(a,M)
a=cv2.imread('n3.png'); q=1.82/4; O['f']=(a,np.float32([[q,0,508-(381-170)*4*q],[0,q,123.5-(328.6-240)*4*q]]))
import sys
for v in (sys.argv[1] if len(sys.argv)>1 else 'fsb'):
    a,M=O[v]; H=place(a,M)
    if v=='f': b=cv2.imread('../t4/c3_f.png')[...,:3]; b=cv2.resize(cv2.copyMakeBorder(b,40,0,0,0,cv2.BORDER_REPLICATE),(4000,4960),interpolation=cv2.INTER_CUBIC); H[1240:]=b[1240:]
    x0,x1=(395,640) if v=='f' else (390,640); s=M[0,0]; ax0,ax1=[int(np.clip((u-M[0,2])/s,0,a.shape[1])) for u in(x0,x1)]; ay0,ay1=[int(np.clip((u-M[1,2])/s,0,a.shape[0])) for u in(-39,232)]
    c=up(a[ay0:ay1,ax0:ax1]); M2=np.float32([[s/4,0,M[0,2]+ax0*s],[0,s/4,M[1,2]+ay0*s]]); w=place(c,M2); m=cv2.warpAffine(np.full(c.shape[:2],255,np.uint8),np.float32([[s,0,M2[0,2]*4],[0,s,(M2[1,2]+40)*4]]),(4000,4960)); m=cv2.GaussianBlur(cv2.erode(m,np.ones((25,25))),(0,0),5)[...,None]/255.; cv2.imwrite(f'H3_{v}.png',(H*(1-m)+w*m).astype(np.uint8)); print(v,c.shape,flush=True)
