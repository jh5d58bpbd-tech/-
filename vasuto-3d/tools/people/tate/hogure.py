# ほつれ毛の印。前と後ろの絵の、細く外へ出た毛だけ、透けの値を少し下げておく（material.ts の vLo が読む）: python hogure.py 番号…
import cv2,numpy as np,sys,os
for k in sys.argv[1:]:
    f=f'kami{k}.png'; b=f'kami{k}_moto.png'
    if not os.path.exists(b): cv2.imwrite(b,cv2.imread(f,-1))
    a=cv2.imread(b,-1)
    for y in(0,1024) if k!='5' else (): # 左半分が、前と後ろ
        t=a[y:y+1024,:1024,3]; m=(t>110).astype(np.uint8); e=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r)); s=cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_OPEN,e(17)),e(5)); lo=s==0; t[lo]=(t[lo]*.72).astype(np.uint8); print(k,y,int((lo&(m>0)).sum()),int(m.sum()))
    cv2.imwrite(f,a)
    if k=='6': # 耳の下の、宙に浮く短い毛。首の毛は横と後ろの絵が受け持つ
        a=cv2.imread(f,-1); gy,gx=np.mgrid[0:1024,0:1024]; w=np.abs(((gx+gy*.35)/31.)%1-.5)*2+.5*np.abs(((gx)/73.)%1-.5); q=a[:1024,:1024,3]; q[gy>494+w*52]=0; cv2.imwrite(f,a)
    if k=='5': # ほほの横の茶色い切れ端を消し、切り口を毛先の形に
        a=cv2.imread(f,-1); q=a[:1024,:1024,3]; gy,gx=np.mgrid[0:1024,0:1024]; w=np.abs(((gx+gy*.5)/27.)%1-.5)*2; q[(gx>182)&(gx<262)&(gy>600)&(gy<900)]=0; q[(gx<262)&(gy>730+w*110+gx*.15)]=0; cv2.imwrite(f,a)
    if k=='7': # 飾りの無い側の後ろ髪。四角い板をやめ、後ろの絵の編み込みと流れを回りこませる
        a=cv2.imread(f,-1); m0=cv2.imread(b,-1); B=m0[1024:,:1024].astype(np.float32); r=a[1024:,1024:].astype(np.float32); gy,gx=np.mgrid[0:1024,0:1024].astype(np.float32)
        t=cv2.remap(B,440+(731-gx)*.95,gy,cv2.INTER_CUBIC,borderValue=0); pl=np.zeros((1024,1024),np.float32); cv2.fillPoly(pl,[np.array([(470,285),(600,262),(790,262),(790,800),(500,800),(522,610),(542,560),(542,455),(478,445)])],1.); g=np.clip(cv2.GaussianBlur(pl,(0,0),9)*1.6-.3,0,1)[...,None]
        xm=731-np.clip((gy-400)/330,0,1.3)**2*62; al=t[...,3]*np.clip((xm-gx)/3+.5,0,1); al=np.where(gy<430,np.minimum(al,r[...,3]),al); o=r.copy(); o[...,:3]=r[...,:3]*(1-g)+t[...,:3]*g; o[...,3]=r[...,3]*(1-g[...,0])+al*g[...,0]; a[1024:,1024:]=o.clip(0,255).astype(np.uint8); cv2.imwrite(f,a)
