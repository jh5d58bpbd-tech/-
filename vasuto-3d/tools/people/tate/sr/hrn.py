# シグレ・オボロ・ナギ：元の図を4倍→台紙へ（合わせの数値は SIFT で求めたもの）→頭はさらに4倍: python hrn.py 番号…  → H{k}_{f,s,b}.png
import cv2,numpy as np,sys; av=sys.argv[1:]
from up import up
# 面: (倍率, 横のずれ, 縦のずれ, 台紙で使う横の範囲, 頭の横の範囲, 頭の下)
J={'1':dict(f=(1.809,-426.606,-169.774,(280,730),(375,620),240),s=(1.869,-1177.317,-194.107,(330,820),(385,710),260),b=(1.836,-840.179,-172.375,(270,740),(370,620),260)),
   '4':dict(f=(2.058,-1192.763,-45.056,(220,790),(320,600),250),s=(2.072,-1618.876,-45.323,(330,860),(400,690),260),b=(2.062,-2061.557,-45.143,(260,860),(380,710),260)),
   '2':dict(f=(1.59,94.448,-24.02,(100,995),(330,680),200),s=(2.222,-910.56,-497.515,(330,850),(380,700),210),b=(2.247,-1488.483,-511.974,(250,760),(400,600),210))}
for a_ in av:
    k=a_[0]; T=cv2.imread(f'../zip_3ff/f0{k}.webp')
    for v in (a_[1:] or 'fsb'):
        q,tx,ty,(bx0,bx1),(hx0,hx1),hy=J[k][v]; px=lambda x,y:(int(np.clip((x-tx)/q,0,T.shape[1])),int(np.clip((y-ty)/q,0,T.shape[0]))); (x0,y0),(x1,y1)=px(bx0,-38),px(bx1,1199); src=T[y0:y1,x0:x1]; pc=tuple(int(t) for t in np.median(src[:6].reshape(-1,3),0))
        def put(im,X0,Y0,n): s=q/n; return np.float32([[s*4,0,(tx+X0*q+s/2-q/2)*4],[0,s*4,(ty+Y0*q+s/2-q/2+40)*4]])
        a=up(src); M=put(a,x0,y0,4); H=cv2.warpAffine(a,M,(4000,4960),flags=cv2.INTER_CUBIC,borderValue=pc)
        (gx0,gy0),(gx1,gy1)=px(hx0,-38),px(hx1,hy); c=a[(gy0-y0)*4:(gy1-y0)*4,(gx0-x0)*4:(gx1-x0)*4]; w_=up(c); M=put(w_,gx0,gy0,16); w=cv2.warpAffine(w_,M,(4000,4960),flags=cv2.INTER_AREA); m=cv2.warpAffine(np.full(w_.shape[:2],255,np.uint8),M,(4000,4960)); m=cv2.GaussianBlur(cv2.erode(m,np.ones((25,25))),(0,0),5)[...,None]/255.
        cv2.imwrite(f'H{k}_{v}.png',(H*(1-m)+w*m).astype(np.uint8)); print('OK',k,v,src.shape,w_.shape,flush=True)
