"""元絵2枚から切り抜き・まばたき・口の差分・背景を作る。使い方: assets.py 元絵フォルダ(01.png,02.png) 切り抜きフォルダ(k_*.png) 出力先"""
import cv2, numpy as np, sys
Z,K,O=sys.argv[1:4]
def poly(sh,p,blur=2):
    m=np.zeros(sh[:2],np.uint8);cv2.fillPoly(m,[np.array(p,np.int32)],255)
    return cv2.GaussianBlur(m,(0,0),blur)/255. if blur else m
def fill(img,p,grain=0):
    m=poly(img.shape,p,0);m=cv2.dilate(m,np.ones((3,3),np.uint8))
    x,y,w,h=cv2.boundingRect(m);x-=12;y-=12;w+=24;h+=24
    a=img[y:y+h,x:x+w].astype(np.float32);mm=m[y:y+h,x:x+w]>0
    b=cv2.inpaint(a.astype(np.uint8),mm.astype(np.uint8)*255,5,cv2.INPAINT_TELEA).astype(np.float32)
    for _ in range(1500):
        c=cv2.blur(b,(3,3));b[mm]=c[mm]
    if grain:
        g=np.random.default_rng(1).normal(0,grain,b.shape[:2]).astype(np.float32)
        g=cv2.GaussianBlur(g,(0,0),sigmaX=2.5,sigmaY=.7)*2;b[mm]+=g[mm][:,None]
    img[y:y+h,x:x+w]=np.clip(b,0,255)
def curve(img,c,half,ang,sag,th,col,lash=0):
    """傾いた弧を4倍解像度で描く"""
    S=4;ov=np.zeros((img.shape[0]*S,img.shape[1]*S),np.uint8)
    u=np.array([np.cos(ang),np.sin(ang)]);v=np.array([-u[1],u[0]]);c=np.array(c,float)
    pt=lambda t,o=0:c+u*half*t+v*(sag*(1-t*t)-sag/2+o)
    ts=np.linspace(-1,1,60)
    for a,b in zip(ts[:-1],ts[1:]):
        w=max(1,int(S*th*(.35+.65*(1-abs((a+b)/2)**2.5))))
        cv2.line(ov,tuple(int(q*S) for q in pt(a)),tuple(int(q*S) for q in pt(b)),255,w,cv2.LINE_AA)
    for t in ([-.85,-.55,.55,.85] if lash else []):
        p=pt(t);q=p+v*lash+u*lash*np.sign(t)*.8
        cv2.line(ov,tuple(int(z*S) for z in p),tuple(int(z*S) for z in q),255,int(S*th*.4),cv2.LINE_AA)
    a=cv2.resize(ov,(img.shape[1],img.shape[0]),interpolation=cv2.INTER_AREA)[...,None]/255.
    img[:]=(img*(1-a)+np.array(col)*a).astype(np.uint8)
def finish(name,bgr,alpha,pad=14,out=5):
    h,w=alpha.shape;A=np.zeros((h+2*pad,w+2*pad),np.float32);A[pad:-pad,pad:-pad]=alpha
    C=cv2.copyMakeBorder(bgr,pad,pad,pad,pad,cv2.BORDER_REPLICATE).astype(np.float32)
    d=cv2.dilate((A>.5).astype(np.uint8)*255,cv2.getStructuringElement(2,(2*out+1,2*out+1)))
    d=cv2.GaussianBlur(d,(0,0),1.3)/255.;T=np.maximum(d,A)
    rgb=(C*A[...,None]+255*(T-A)[...,None])/np.maximum(T,1e-4)[...,None]
    cv2.imwrite(f'{O}/{name}.png',np.dstack([np.clip(rgb,0,255),T*255]).astype(np.uint8))
def load(n,keep,lo,hi):
    k=cv2.imread(f'{K}/k_{n}.png',-1);c=cv2.imread(f'{K}/c_{n}.png')
    a=np.clip((k[...,3]/255.-lo)/(hi-lo),0,1)*poly(k.shape,keep)
    m=(a>.3).astype(np.uint8);n_,l,st,_=cv2.connectedComponentsWithStats(m)   # 離れたゴミを消す
    big=1+np.argmax(st[1:,4]);near=cv2.dilate((l==big).astype(np.uint8),np.ones((7,7)))
    return c,(a*near).astype(np.float32)
# --- ユキ
s=1/.7
Y=[(515,42),(560,28),(625,28),(700,80),(735,180),(740,260),(718,400),(690,525),(650,560),(605,540),(575,600),(556,650),(590,722),(560,724),(484,690),(462,745),(80,745),(80,600),(170,572),(150,500),(60,458),(0,340),(0,225),(60,170),(135,150),(140,95),(180,60),(250,60),(278,75),(290,160),(355,150),(340,200),(385,215),(420,150),(455,105)]
y,ya=load('yuki',[(a*s,b*s) for a,b in Y],.22,.55)
eL=[(713,268),(720,250),(740,238),(768,231),(792,238),(806,254),(813,292),(803,314),(780,327),(745,323),(722,306),(715,284)]
eR=[(871,327),(884,312),(905,304),(925,312),(937,333),(943,353),(934,367),(918,384),(895,389),(872,379),(860,358),(864,338)]
mo=[(764,364),(776,366),(838,399),(822,420),(802,431),(782,436),(766,428),(757,405),(758,380)]
# 手と左の髪のまわりは厳しく、右の髪は全部残す
raw=cv2.imread(f'{K}/k_yuki.png',-1)[...,3]/255.
z=poly(ya.shape,[(a*s,b*s) for a,b in [(0,40),(420,40),(440,150),(390,205),(335,215),(200,215),(130,212),(60,232),(120,285),(105,345),(50,335),(0,300)]],4)
ya=(ya*(1-z)+ya*z*np.clip((raw-.72)/.2,0,1)).astype(np.float32)
h=poly(ya.shape,[(a*s,b*s) for a,b in [(612,335),(655,300),(690,215),(715,130),(732,180),(722,221),(711,270),(698,320),(694,382),(681,480),(662,533),(650,480),(632,440),(612,400)]],2)
ya=np.maximum(ya,h).astype(np.float32)
l,st=cv2.connectedComponentsWithStats((ya>.4).astype(np.uint8))[1:3]
ya*=cv2.dilate((l==1+np.argmax(st[1:,4])).astype(np.uint8),np.ones((5,5)))
ang=np.radians(25);dk=(38,28,62)
def yuki(eye,mouth):
    i=y.copy()
    if eye=='c':
        for p in(eL,eR):
            m=cv2.dilate(poly(i.shape,p,0),np.ones((7,7),np.uint8));yy=np.nonzero(m.max(1))[0]
            g=np.clip((np.arange(i.shape[0])-yy[0])/(yy[-1]-yy[0]),0,1)[:,None,None]
            sk=np.array([176,206,250])*(1-g)+np.array([186,214,254])*g      # まぶたの肌色
            m=cv2.GaussianBlur(m,(0,0),2.2)[...,None]/255.;i[:]=(i*(1-m)+sk*m).astype(np.uint8)
        curve(i,(763,300),45,ang,20,6.5,dk,9);curve(i,(901,360),36,ang,17,6,dk,8)
    if mouth!='o':
        o=i.copy();fill(i,mo)
        if mouth=='c':curve(i,(800,392),35,ang,17,3.2,(40,34,110))
        else:
            # 上くちびるの線を軸に、口を縦に縮める
            u=np.array([np.cos(ang),np.sin(ang)]);v=np.array([-u[1],u[0]]);c=np.array([800.,384.]);k=.5
            M=np.outer(u,u)+np.outer(v,v)*k;T=np.hstack([M,(c-M@c)[:,None]])
            w=cv2.warpAffine(o,T,(i.shape[1],i.shape[0]),flags=cv2.INTER_AREA)
            m=cv2.warpAffine((poly(i.shape,mo,0)),T,(i.shape[1],i.shape[0]))
            m=cv2.GaussianBlur(m,(0,0),1)[...,None]/255.;i[:]=(i*(1-m)+w*m).astype(np.uint8)
    return i
for e in 'oc':
    for m in 'ohc':finish(f'yuki_{e}{m}',yuki(e,m),ya)
# --- モク
m,ma=load('moku',[(40,120),(118,118),(98,60),(92,15),(150,10),(255,68),(300,52),(330,55),(372,85),(420,70),(490,140),(470,190),(385,215),(385,330),(385,450),(300,450),(180,430),(130,470),(10,450),(0,370),(40,290)],.22,.55)
finish('moku_o',m,ma)
b=m.copy()
fill(b,[(206,150),(213,139),(224,129),(238,127),(250,133),(254,145),(250,157),(238,165),(222,162),(210,154)],5)
fill(b,[(303,172),(308,160),(320,156),(333,160),(338,175),(340,188),(330,195),(316,191),(306,184)],5)
curve(b,(231,150),21,np.radians(12),12,5,(40,20,35),0);curve(b,(320,178),18,np.radians(20),11,5,(40,20,35),0)
finish('moku_c',b,ma)
c,ca=load('cat',[(52,78),(100,78),(118,170),(130,60),(145,25),(285,40),(295,170),(390,185),(428,195),(428,445),(108,445),(112,330),(112,240),(75,190)],.25,.6)
c2=cv2.resize(c,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_LANCZOS4);finish('cat',c2,np.clip(cv2.resize(ca,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC),0,1))
# --- 背景（元絵の、キャラが写っていない部分）
a=cv2.imread(f'{Z}/01.png')
def bg(n,x,y_,w,sig):
    h=round(w*9/16);q=cv2.resize(a[y_:y_+h,x:x+w],(2016,1134),interpolation=cv2.INTER_CUBIC)
    q=cv2.GaussianBlur(q,(0,0),sig);cv2.imwrite(f'{O}/{n}.jpg',q,[1,93]);return q
q=bg('bg_day',1096,8,952,3.2)
f=q.astype(np.float32)/255;g=f.mean(2,keepdims=True)          # 夜の色に変える
n=(f*.45+g*.55)*np.array([.62,.36,.30])+np.array([.10,.035,.045])
warm=np.clip((f[...,2:3]-f[...,0:1]-.25)*1.6,0,1)*np.clip((f[...,2:3]-.75)*4,0,1)
n=n*(1-warm*.75)+f*warm*.75*np.array([.55,.75,.95])
hsv=cv2.cvtColor(q,cv2.COLOR_BGR2HSV);mk=((hsv[...,0]>14)&(hsv[...,0]<36)&(hsv[...,1]>50)&(hsv[...,2]>200)).astype(np.uint8)
mk[:, :930]=0;mk[:, 1475:]=0;mk[570:]=0;mk[100:330,:1125]=0
mk=cv2.morphologyEx(mk,cv2.MORPH_OPEN,np.ones((9,9)));l,st=cv2.connectedComponentsWithStats(mk)[1:3]
mk=(l==1+np.argmax(st[1:,4])).astype(np.uint8);ct=cv2.findContours(mk,0,2)[0];mk=cv2.drawContours(mk*0,ct,-1,1,-1).astype(np.float32)
mk=cv2.GaussianBlur(mk,(0,0),3)[...,None];gl=cv2.GaussianBlur(mk,(0,0),70)[...,None]
n=n+gl*np.array([.12,.28,.34]);n=n*(1-mk)+f*mk*np.array([.92,.96,.98])
cv2.imwrite(f'{O}/bg_night.jpg',(np.clip(n,0,1)*255).astype(np.uint8),[1,93])
