# 同じ縮尺（1200=1.72m）で頭を並べる。前と横。線は頭のてっぺんから 20 ごと
import hakaru as H,cv2,numpy as np,sys
P=1200/1.72/(1200/(2*24*np.tan(np.radians(1.05/2)))) # 立体の1画素が、台紙の何画素か
row=[]
for id in sys.argv[1:]:
    for v in (0,1):
        ri,ra=H.ref(id,v); f=np.where(ra[...,None],ri,70)[:300,350:650]
        u=0 if v==0 else 1; m=cv2.imread(H.S+f'hakaru/kao/{id}_{u}.png',-1); g=np.where(m[...,3:]>100,m[...,:3],70).astype(np.uint8); a=m[...,3]>100; y=np.where(a[:,300:700].sum(1)>25)[0][0]
        s=P; M=np.float32([[s,0,150-500*s],[0,s,-y*s]]); g=cv2.warpAffine(g,M,(300,300),flags=cv2.INTER_AREA,borderValue=(70,70,70))
        for t in (f:=f.astype(np.uint8).copy(),g):
            pass
        im=[cv2.resize(t,(600,600),interpolation=cv2.INTER_CUBIC) for t in (f,g)]
        for t in im:
            for y in range(0,300,20): cv2.line(t,(0,2*y),(600 if y%100==0 else 12,2*y),(0,255,255),1)
        row+=im
cv2.imwrite(H.S+'ev/kaox.jpg',np.vstack([np.hstack(row[k:k+4]) for k in range(0,len(row),4)]))
