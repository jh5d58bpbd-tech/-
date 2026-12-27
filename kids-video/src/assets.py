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
# --- すい（切り抜きで消えた髪・手・くつは、手で輪郭をなぞって戻す）
y=cv2.imread(f'{K}/c_sui.png');raw=cv2.imread(f'{K}/k_sui.png',-1)[...,3]/255.
ya=np.clip((raw-.35)/.35,0,1)*poly(y.shape,[(165,140),(215,55),(280,15),(400,25),(410,130),(480,110),(590,30),(700,0),(870,0),(960,130),(1010,240),(1010,440),(860,470),(830,560),(960,680),(965,815),(860,815),(810,790),(810,980),(840,1152),(330,1152),(180,900),(230,780),(240,600),(190,400),(250,240)])
A=[ [(953,443),(967,467),(983,487),(1007,498),(1033,502),(1063,492),(1087,477),(1113,462),(1143,453),(1160,460),(1133,467),(1100,483),(1063,512),(1037,518),(1007,516),(980,513),(930,520),(880,440)],
 [(880,430),(950,440),(965,500),(980,513),(1007,532),(1037,536),(1073,531),(1103,520),(1133,512),(1160,513),(1127,526),(1090,540),(1098,560),(1070,590),(1042,612),(1010,628),(977,652),(955,656),(930,640),(900,655),(880,655),(850,623),(813,565),(810,500),(850,470)],
 [(945,722),(967,730),(977,757),(995,757),(998,767),(980,777),(962,785),(980,796),(978,804),(957,803),(925,799),(940,770)],
 [(215,343),(154,363),(104,390),(62,428),(38,465),(35,495),(42,518),(58,541),(63,534),(58,503),(58,472),(73,441),(108,407),(154,384),(206,369)],
 [(205,406),(162,428),(127,453),(96,484),(77,518),(63,557),(60,599),(69,630),(92,643),(131,647),(146,672),(173,695),(188,711),(190,734),(177,747),(154,749),(138,734),(135,707),(119,703),(119,734),(135,757),(165,772),(192,768),(212,749),(217,711),(238,726),(262,745),(280,735),(300,590),(255,550),(235,505),(212,449)],
 [(304,593),(265,618),(252,645),(244,665),(248,703),(265,732),(277,736),(319,724),(365,690),(375,626),(327,600)],
 [(700,1005),(740,999),(763,988),(787,993),(807,1013),(817,1043),(818,1073),(810,1088),(822,1120),(833,1152),(655,1152),(690,1120),(712,1070)],
 [(600,40),(540,75),(490,120),(440,170),(410,205),(410,235),(470,215),(500,200),(470,250),(430,320),(455,360),(540,400),(600,200)],
 [(880,100),(940,180),(975,260),(985,330),(985,400),(962,440),(900,440),(880,400),(890,300)],
 [(176,157),(190,150),(235,180),(275,205),(285,240),(245,228),(200,200)] ]
HO=[ [(185,478),(154,495),(131,507),(100,545),(83,580),(81,603),(96,622),(127,634),(121,611),(123,580),(135,541),(154,507)],
 [(210,538),(185,553),(167,588),(169,626),(183,653),(188,640),(185,611),(192,572)],[(246,592),(231,622),(231,645),(240,665),(250,638),(256,600)] ]
S_=3
def smooth(ps):   # なぞった線をなめらかに
    m=np.zeros((y.shape[0],y.shape[1]),np.float32)
    for q in ps:
        r=np.array(q,float)
        for _ in range(2):n=np.roll(r,-1,0);r=np.stack([r*.75+n*.25,r*.25+n*.75],1).reshape(-1,2)
        k=np.zeros((y.shape[0]*S_,y.shape[1]*S_),np.uint8);cv2.fillPoly(k,[(r*S_).astype(np.int32)],255);m=np.maximum(m,cv2.resize(k,(y.shape[1],y.shape[0]),interpolation=cv2.INTER_AREA)/255.)
    return m
ya=(np.maximum(ya,smooth(A))*(1-smooth(HO))).astype(np.float32)
l,st=cv2.connectedComponentsWithStats((ya>.4).astype(np.uint8))[1:3];ya*=cv2.dilate((l==1+np.argmax(st[1:,4])).astype(np.uint8),np.ones((3,3)))
eL=[(620,290),(630,268),(650,255),(680,250),(706,257),(724,272),(735,292),(733,316),(716,346),(695,353),(660,346),(640,336),(627,315)]
eR=[(806,352),(822,337),(843,329),(863,335),(879,350),(884,368),(879,390),(865,405),(838,419),(815,413),(795,399),(794,378)]
mo=[(681,390),(703,393),(742,406),(775,433),(755,463),(726,476),(705,480),(687,468),(676,440),(676,415)]
ang=np.radians(25);dk=(38,28,62)
def sui(eye,mouth):
    i=y.copy()
    if eye=='c':
        for p in(eL,eR):
            m=cv2.dilate(poly(i.shape,p,0),np.ones((7,7),np.uint8));yy=np.nonzero(m.max(1))[0]
            g=np.clip((np.arange(i.shape[0])-yy[0])/(yy[-1]-yy[0]),0,1)[:,None,None]
            sk=np.array([184,212,252])*(1-g)+np.array([186,214,253])*g
            m=cv2.GaussianBlur(m,(0,0),2.2)[...,None]/255.;i[:]=(i*(1-m)+sk*m).astype(np.uint8)
        curve(i,(680,314),46,ang,20,6.5,dk,9);curve(i,(838,384),38,ang,17,6,dk,8)
    if mouth!='o':
        o=i.copy();fill(i,mo)
        if mouth=='c':curve(i,(722,428),36,ang,17,3.2,(40,34,110))
        else:
            u=np.array([np.cos(ang),np.sin(ang)]);v=np.array([-u[1],u[0]]);c=np.array([724.,416.]);k=.5
            M=np.outer(u,u)+np.outer(v,v)*k;T=np.hstack([M,(c-M@c)[:,None]])
            w=cv2.warpAffine(o,T,(i.shape[1],i.shape[0]),flags=cv2.INTER_AREA)
            m=cv2.GaussianBlur(cv2.warpAffine(poly(i.shape,mo,0),T,(i.shape[1],i.shape[0])),(0,0),1)[...,None]/255.;i[:]=(i*(1-m)+w*m).astype(np.uint8)
    return i
for e in 'oc':
    for m in 'ohc':finish(f'sui_{e}{m}',sui(e,m),ya)
# --- びび
m,ma=load('bibi',[(0,0),(505,0),(505,600),(0,600)],.25,.6)
finish('bibi_o',m,ma)
b=m.copy()
fill(b,[(179,157),(182,144),(190,133),(200,129),(210,133),(213,146),(210,157),(195,159)],5)
fill(b,[(275,172),(279,157),(291,151),(304,155),(312,168),(311,183),(303,191),(290,189),(279,181)],5)
tan=(125,150,185);curve(b,(196,148),15,np.radians(8),10,3.6,tan);curve(b,(294,173),17,np.radians(20),11,3.8,tan)
finish('bibi_c',b,ma)
c,ca=load('cat',[(52,78),(100,78),(118,170),(130,60),(145,25),(285,40),(295,170),(390,185),(428,195),(428,445),(108,445),(112,330),(112,240),(75,190)],.25,.6)
c2=cv2.resize(c,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_LANCZOS4);finish('cat',c2,np.clip(cv2.resize(ca,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC),0,1))
# --- 背景（元絵の、キャラが写っていない部分）
a=cv2.imread(f'{Z}/01.png');x0,y0,w=1040,100,800;h=w*9//16;k=2016/w
q=cv2.GaussianBlur(cv2.resize(a[y0:y0+h,x0:x0+w],(2016,1134),interpolation=cv2.INTER_CUBIC),(0,0),3.2);q[:,:230]=q[:,230:460][:,::-1]   # 左端に写った髪を隠す
cv2.imwrite(f'{O}/bg_day.jpg',q,[1,93])
f=q.astype(np.float32)/255;g=f.mean(2,keepdims=True)          # 夜の色に変える
n=(f*.45+g*.55)*np.array([.62,.36,.30])+np.array([.10,.035,.045])
warm=np.clip((f[...,2:3]-f[...,0:1]-.25)*1.6,0,1)*np.clip((f[...,2:3]-.75)*4,0,1)
n=n*(1-warm*.75)+f*warm*.75*np.array([.55,.75,.95])
mk=np.zeros(q.shape[:2],np.float32);cv2.circle(mk,(int((1572-x0)*k),int((239-y0)*k)),int(125*k),1.,-1)  # 月だけ明るいまま
mk=cv2.GaussianBlur(mk,(0,0),4)[...,None];gl=cv2.GaussianBlur(mk,(0,0),70)[...,None]
n=n+gl*np.array([.12,.28,.34]);n=n*(1-mk)+f*mk*np.array([.92,.96,.98])
cv2.imwrite(f'{O}/bg_night.jpg',(np.clip(n,0,1)*255).astype(np.uint8),[1,93])
