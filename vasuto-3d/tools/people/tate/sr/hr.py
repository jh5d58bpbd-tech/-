# 設定画の三方の図を、四倍→頭だけさらに四倍にして、台紙(1単位=4画素、上に40の余白)へ: python hr.py 番号
import cv2,numpy as np,sys,runpy
k=sys.argv[1]; sys.argv=['x']; from up import up
G=runpy.run_path('../t4/dai3.py')['G'][k][1]; O={'8':dict(f=(700,20),s=(945,20),b=(1140,20)),'7':dict(f=(480,40),s=(760,40),b=(930,40)),'6':dict(f=(495,55),s=(930,55),b=(728,55))}[k]; HY={'8':245,'7':330,'6':200}[k]; HX={'8':(360,655),'7':(300,680),'6':(405,600)}[k]
for v in 'fsb':
    a=cv2.imread(f'o{k}{v}.png'); x0,x1,y0,y1,yt,yb,cx=G[v]; q=1200/(yb-yt); ox,oy=O[v]
    # 画素 p(四倍) → 元 X=(p+.5)/4+ox → 単位 u=500+(X-cx)*q
    s=q/4; tx=500+(ox-cx)*q; ty=(oy-yt)*q; M=np.float32([[s*4,0,tx*4],[0,s*4,(ty+40)*4]]); H=cv2.warpAffine(a,M,(4000,4960),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(250,250,250))
    hx=HX if v!='s' else (380,660); ax0,ax1=[int(np.clip((u-tx)/s,0,a.shape[1])) for u in hx]; ay0,ay1=[int(np.clip((u-ty)/s,0,a.shape[0])) for u in(-38,HY)]
    c=up(a[ay0:ay1,ax0:ax1]); s2=s/4; M2=np.float32([[s2*4,0,(tx+ax0*s)*4],[0,s2*4,(ty+ay0*s+40)*4]]); w=cv2.warpAffine(c,M2,(4000,4960),flags=cv2.INTER_AREA if s2*4<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0)); m=cv2.warpAffine(np.full(c.shape[:2],255,np.uint8),M2,(4000,4960)); m=cv2.GaussianBlur(cv2.erode(m,np.ones((25,25))),(0,0),5)[...,None]/255.; H=(H*(1-m)+w*m).astype(np.uint8); cv2.imwrite(f'H{k}_{v}.png',H); print(v,a.shape,c.shape,flush=True)
