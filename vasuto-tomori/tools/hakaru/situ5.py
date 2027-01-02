# 質感をそろえた設定画5枚（docs/situ5）の四方向と、ゲームの立体の輪郭を重ねて測る
# 使い方: python situ5.py 設定画フォルダ 立体の絵フォルダ（toru.js の id_0..3.png） 出力フォルダ id…
# 傘（マヨイ）と手に持つ武器は立体に無いので、傘は肩から下だけを比べる。並びは 前・右・後ろ・左
import cv2,numpy as np,sys,glob
SRC,OUT,DST=sys.argv[1:4]; F=dict(rino='10-rino',ena='11-ena',ren='12-ren',mori='13-konoha',mayoi='14-mayoi'); CX=dict(rino=(85,435,745,1060),ena=(95,400,715,1025),ren=(70,385,700,1030),mori=(70,425,715,1030),mayoi=(75,385,720,1030))
U={0:0,1:3,2:2,3:1}; JP='前右後左'; TOP=dict(mayoi=(235,))
def big(a): n,l,s,_=cv2.connectedComponentsWithStats(a.astype(np.uint8)); return l==1+s[1:,4].argmax()
def ref(id,v):
    im=cv2.imread(glob.glob(f'{SRC}/{F[id]}*')[0]); c=CX[id]; x0=c[v]; x1=c[v+1] if v<3 else 1330; im=im[14:618,max(0,x0-10):x1]; f=im.astype(np.float32); bg=np.median(np.r_[f[:12].reshape(-1,3),f[:,:5].reshape(-1,3)],0); d=np.abs(f-bg).max(2); t=14 if id=='ren' else 22
    a=(d>t); a=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2),np.uint8)); a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); return im,big(a)
def norm(im,a,y0,y1,cx): s=1200/(y1-y0); M=np.float32([[s,0,500-cx*s],[0,s,-y0*s]]); return cv2.warpAffine(im,M,(1000,1200)),cv2.warpAffine(a.astype(np.uint8),M,(1000,1200))>0
for id in sys.argv[4:]:
    row=[]; txt=[]
    for v in range(4):
        ri,ra=ref(id,v); g=cv2.imread(f'{OUT}/{id}_{U[v]}.png',-1); ga=big(g[...,3]>100); gi=g[...,:3]; ys=np.where(ga.sum(1)>2)[0]; gi,ga=norm(gi,ga,ys[0],ys[-1]+1,np.where(ga.any(0))[0][[0,-1]].mean())
        yr=np.where(ra.sum(1)>3)[0]; top={'mayoi':88}.get(id,yr[0]); best=(0,)
        for q in np.linspace(.94,1.06,7):
            for dx in range(-60,61,6):
                h=(yr[-1]+1-top)*q; a=norm(ri,ra,yr[-1]+1-h,yr[-1]+1,(np.where(ra[int(top+120):].any(0))[0][[0,-1]].mean())+dx*.5); y=TOP.get(id,(0,))[0]; i=(a[1][y:]&ga[y:]).sum()/(a[1][y:]|ga[y:]).sum()
                if i>best[0]: best=(i,)+a
        i,ri,ra=best; o=np.full((1200,1000,3),40,np.uint8); o[ra&ga]=150; o[ra&~ga]=(60,60,240); o[ga&~ra]=(240,150,40); row.append(np.hstack([cv2.resize(x[:,100:900],(300,450),interpolation=3) for x in(ri,np.where(ga[...,None],gi,40).astype(np.uint8),o)])); txt.append(f'{JP[v]} {i*100:.0f}')
    print(id,'輪郭の重なり％',' '.join(txt)); cv2.imwrite(f'{DST}/s5_{id}.jpg',np.vstack([np.hstack(row[:2]),np.hstack(row[2:])]))
