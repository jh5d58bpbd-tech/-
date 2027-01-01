# ほつれ毛の印。前と後ろの絵の、細く外へ出た毛だけ、透けの値を少し下げておく（material.ts の vLo が読む）: python hogure.py 番号…
import cv2,numpy as np,sys,os
for k in sys.argv[1:]:
    f=f'kami{k}.png'; b=f'kami{k}_moto.png'
    if not os.path.exists(b): cv2.imwrite(b,cv2.imread(f,-1))
    a=cv2.imread(b,-1)
    for y in(0,1024): # 左半分が、前と後ろ
        t=a[y:y+1024,:1024,3]; m=(t>110).astype(np.uint8); e=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r)); s=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_OPEN,e(17)),e(5)); lo=s==0; t[lo]=(t[lo]*.72).astype(np.uint8); print(k,y,int((lo&(m>0)).sum()),int(m.sum()))
    cv2.imwrite(f,a)
    if k=='6': # 耳の下の、宙に浮く短い毛。首の毛は横と後ろの絵が受け持つ
        a=cv2.imread(f,-1); gy,gx=np.mgrid[0:1024,0:1024]; w=np.abs(((gx+gy*.35)/31.)%1-.5)*2+.5*np.abs(((gx)/73.)%1-.5); q=a[:1024,:1024,3]; q[gy>494+w*52]=0; cv2.imwrite(f,a)
