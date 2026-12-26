# ユキの設定画から、モク・床の影・髪のまわりの暗いふちを落とす
import cv2,numpy as np
S='/tmp/claude-0/s/068880560709/scratchpad/hull/'
Y=np.arange(1000); ln=lambda P:np.interp(Y,[p[0] for p in P],[p[1] for p in P])[:,None]
for v in range(4):
    m=cv2.imread(S+f'00_{v}.png',-1); ys=np.where((m[...,3]>120).sum(1)>2)[0]; m=m[ys.min():ys.max()+1]; m=cv2.resize(m,(round(m.shape[1]*1000/m.shape[0]),1000),interpolation=cv2.INTER_CUBIC); X=np.arange(m.shape[1])[None,:]; y=Y[:,None]; k=np.zeros(m.shape[:2],bool)
    if v==0: k|=(y>680)&(X<ln([(680,200),(850,212),(940,206),(960,196),(1000,190)]))
    if v==1: k|=(y>680)&(X>ln([(680,345),(720,318),(780,297),(850,292),(905,298),(935,322),(960,352),(985,392),(1000,392)])); k|=(y>700)&(X<ln([(700,228),(760,233),(850,238),(900,222),(1000,214)]))
    if v==3: k|=(y>680)&(X<ln([(680,212),(745,240),(780,258),(850,258),(895,246),(925,200),(945,168),(960,150),(1000,150)])); k|=(y>820)&(X>ln([(820,325),(900,312),(945,316),(1000,322)])); k|=y>984
    m[k,3]=0
    lum=m[...,:3].max(2); reg=[(X<ln([(0,230),(60,185),(150,172),(170,150),(480,120),(500,60)]))&(y<500)|(X>330)&(y<150),(X<ln([(0,260),(150,190),(200,150),(300,125),(500,118),(505,0)]))&(y<520)|(X>ln([(0,330),(150,322),(340,345),(345,900)]))&(y>140)&(y<345),(X>ln([(0,230),(150,250),(300,340),(500,355)]))&(y<510)|(X<130)&(y<140),(X>ln([(0,280),(120,320),(250,390),(420,400),(480,350)]))&(y<510)|(X<ln([(0,0),(140,150),(330,165),(420,140)]))&(y<420)][v]
    dark=reg&(lum<105); a=m[...,3]>60; out=~a
    for _ in range(60): n=cv2.dilate(out.astype(np.uint8),np.ones((3,3)))>0; n=out|(n&dark); 
    # 外がわから暗い所だけをたどって落とす
    out=~a
    while True:
        n=out|((cv2.dilate(out.astype(np.uint8),np.ones((3,3)))>0)&dark)
        if (n==out).all(): break
        out=n
    m[out,3]=0; nn,l,s,_=cv2.connectedComponentsWithStats((m[...,3]>100).astype(np.uint8)); big=s[1:,4].argmax()+1; m[(l!=big)&(l>0),3]=0
    if v!=0: pass
    cv2.imwrite(S+f'00c_{v}.png',m)
r=[]
for v in range(4): m=cv2.imread(S+f'00c_{v}.png',-1); a=m[...,3:]/255.; r.append((m[...,:3]*a+np.array([90,200,90])*(1-a)).astype(np.uint8))
cv2.imwrite(S+'../y1.jpg',np.hstack(r))
