from ko import *; import sys
k=sys.argv[1]; vs=[int(c) for c in (sys.argv[2] if len(sys.argv)>2 else '0123')]; y0,y1=(int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else (0,2400); f=1500/(y1-y0) if len(sys.argv)>4 else .5; o=[]
for v in vs:
    im=cv2.imread(f'{D}K{k}_{v}.png',-1)[y0:y1]; X0=int(sys.argv[5]) if len(sys.argv)>5 else 550; X1=2000-X0; im=im[:,X0:X1]; a=(im[...,:3]*(im[...,3:]/255.)+np.array([60,40,60])*(1-im[...,3:]/255.)).astype(np.uint8); a=cv2.resize(a,None,fx=f,fy=f,interpolation=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC); g=100
    for t in range(-X0%g,im.shape[1],g): p=int(t*f); cv2.line(a,(p,0),(p,a.shape[0]),(120,120,120),1); cv2.putText(a,str(t+X0),(p+2,10),0,.36,(255,255,255),1)
    for t in range(-(-y0//g)*g,y1,g): p=int((t-y0)*f); cv2.line(a,(0,p),(a.shape[1],p),(120,120,120),1); cv2.putText(a,str(t),(1,p-2),0,.36,(255,255,255),1)
    o.append(cv2.copyMakeBorder(a,0,0,0,8,cv2.BORDER_CONSTANT))
cv2.imwrite(S+'ev/P.jpg',np.hstack(o))
