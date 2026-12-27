"""上着の正面。髪に隠れた所を、まわりの布の色で埋める（立体では、そこにも髪の房が重なる）"""
import cv2,numpy as np; S='/tmp/claude-0/s/068880560709/scratchpad/'
im=cv2.imread(S+'y4/ref_front.png',-1)[...,:3]; H,W=im.shape[:2]; f=im.astype(float); mn,mx=f.min(2),f.max(2); sat=(mx-mn)/(mx+1); yy,xx=np.mgrid[0:H,0:W]
P=lambda p:(np.array(p)/.72+[600,540]).astype(np.int32)
A=np.zeros((H,W),np.uint8); cv2.fillPoly(A,[P([(338,115),(385,20),(470,20),(452,115),(408,200),(392,300),(437,408),(412,412),(345,290),(332,200)])],1)
L=np.zeros((H,W),np.uint8); cv2.fillPoly(L,[P([(-300,-60),(310,-60),(306,60),(290,125),(232,215),(212,300),(200,330),(214,440),(196,450),(186,385),(168,470),(130,560),(100,640),(-300,640)])],1)
thin=((mn>118)&(sat<.34)&(yy>600)&(yy<1200)&(xx>850)&(xx<1290)).astype(np.uint8); thin=cv2.dilate(thin,np.ones((7,7)))
o=im.astype(np.float32); m=(A|L|thin)>0
for y in range(500,1480):
    r=m[y]; x=np.where(~r)[0]; 
    if len(x)<9 or not r.any(): continue
    good=x[(x>620)&(x<1500)]; 
    if len(good)<9: continue
    b=cv2.blur(o[y][None],(9,1))[0]; q=np.where(r)[0]; o[y,q]=np.stack([np.interp(q,good,b[good,k]) for k in range(3)],1)
bl=cv2.GaussianBlur(o,(0,0),5); w=cv2.GaussianBlur(m.astype(np.float32),(0,0),3)[...,None]; o=o*(1-w)+bl*w; o=np.clip(o,0,255).astype(np.uint8); cv2.imwrite(S+'y4/coat.png',o); cv2.imwrite(S+'y4/coatm.png',(L*255))
v=np.hstack([im[540:1560,600:1500],o[540:1560,600:1500]]); cv2.imwrite(S+'ev/coat.jpg',cv2.resize(v,None,fx=.7,fy=.7,interpolation=3))
