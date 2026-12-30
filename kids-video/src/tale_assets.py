"""第1話「おてつだいのあかり」の素材。使い方: tale_assets.py 絵(png)のフォルダ 切り抜き(k_*.png)のフォルダ 出力先"""
import sys,os,cv2,numpy as np
SRC,CUT,OUT=sys.argv[1:4];os.makedirs(OUT,exist_ok=True);K=2
def rot(cx,cy,a,b,th,n=60):
    t=np.linspace(0,2*np.pi,n);x,y=a*np.cos(t),b*np.sin(t);c,s=np.cos(th),np.sin(th);return np.stack([cx+x*c-y*s,cy+x*s+y*c],1)
def mask(sh,p):
    m=np.zeros(sh[:2],np.uint8);cv2.fillPoly(m,[np.round(p*16).astype(np.int32)],255,cv2.LINE_AA,4);return m/255.
def skinfill(im,m,skin):
    """目や口を、まわりの肌の色でなめらかに埋める"""
    f=im.astype(np.float64);hole=m>.02;good=(np.abs(f-skin).max(2)<62)&~hole
    near=cv2.dilate(hole.astype(np.uint8),np.ones((13,13)))>0;w=(good&near).astype(float);out=f.copy();num=np.zeros_like(f);den=np.zeros(hole.shape)
    for s in(3,6,12):
        a=cv2.GaussianBlur(w,(0,0),s);b=cv2.GaussianBlur(f*w[...,None],(0,0),s);q=10.**(-s);num+=b*q;den+=a*q
    F=num/np.maximum(den,1e-30)[...,None];out[hole]=F[hole];M=cv2.GaussianBlur(m,(0,0),.7)[...,None];return f*(1-M)+out*M
def curve(im,p,col,w):
    p=np.array(p,float)*K;t=np.linspace(0,1,40)[:,None];c=2*p[1]-(p[0]+p[2])/2;q=(1-t)**2*p[0]+2*t*(1-t)*c+t*t*p[2]
    m=np.zeros(im.shape[:2],np.uint8)
    for i in range(39):
        k=i/38;cv2.line(m,*[tuple(np.round(v*16).astype(int).tolist()) for v in(q[i],q[i+1])],255,max(1,round(w*K*(.55+.45*np.sin(np.pi*k)))),cv2.LINE_AA,4)
    m=cv2.GaussianBlur(m,(0,0),.6)[...,None]/255.;return im*(1-m)+np.array(col)*m
# 切り抜き画像の中の座標。eye=(中心x,y,横,縦,傾き) lid=閉じた目の線 mouth=同じ smile=閉じた口の線
C=dict(
 sui=dict(skin=(190,222,253),eye=[(240.5,146,24.5,21.5,.12),(311,169.5,19.5,20.5,.25)],lid=[((220,150),(239,160),(263,154)),((293,174),(309,182),(328,170))],mouth=(262.5,200.5,22,19.5,.22),smile=((249,192),(261,202),(279,198)),col=(30,28,60)),
 kim=dict(skin=(180,215,252),eye=[],lid=[],mouth=(150,148,17,12.5,.2),smile=((139,144),(149,151),(161,148)),col=(40,40,110)),
 mir=dict(skin=(45,95,180),eye=[(143.5,109.5,14.5,12.5,.12),(187.5,120,12,12,.3)],lid=[((131,110),(143,118),(156,115)),((177,121),(187,128),(199,124))],mouth=(160,144,19.5,14,.22),smile=((147,138),(159,147),(173,144)),col=(20,20,60)),
 ast=dict(skin=(85,145,230),eye=[(109.5,102,15,13.5,.1),(158,98,15,13.5,-.12)],lid=[((97,103),(109,111),(122,106)),((146,103),(158,107),(171,99))],mouth=(136.5,137,21,17,-.05),smile=((122,131),(136,142),(151,130)),col=(20,25,70)))
# ふる手: (手の範囲, 回す中心, 半径)。中心のまわりは丸く残すので、回してもすき間が出ない
HAND=dict(sui=([(45,60),(75,18),(172,60),(172,110),(152,166),(84,166)],(121,152),24),cat=([(0,30),(62,30),(70,100),(98,128),(72,168),(40,150)],(72,140),27))
TAIL=dict(bibi=([(190,167),(205,158),(225,157),(244,170),(244,196),(230,211),(202,213),(188,202)],(199,208),13),cat=([(284,352),(284,320),(300,300),(300,150),(385,140),(385,300),(320,362)],(286,337),22))
def save(n,bgr,a):
    k=n if n in HAND else n.split('_')[0]
    if k in HAND:
        p,(cx,cy),r=HAND[k];m=mask(a.shape,np.array(p,float)*K)
        if k=='sui':h=cv2.cvtColor(bgr.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2HSV);m=m*(1-cv2.dilate(((h[...,0]>70)&(h[...,0]<105)&(h[...,1]>80)).astype(np.uint8),np.ones((3,3))));m=m*(bgr.max(2)>105)
        Y,X=np.mgrid[:a.shape[0],:a.shape[1]];d=np.clip((r*K-np.hypot(X-cx*K,Y-cy*K))/3+.5,0,1)
        cv2.imwrite(f'{OUT}/{k}_hand.png',np.dstack([bgr.clip(0,255),a*m*255]).astype(np.uint8));a=a*(1-m*(1-d))
    cv2.imwrite(f'{OUT}/{n}.png',np.dstack([bgr.clip(0,255),a*255]).astype(np.uint8))
_save=save
def save(n,bgr,a):
    k=n.split('_')[0]
    if n in('bibi_oo','cat_oo'):
        p,(cx,cy),r=TAIL[k];m=mask(a.shape,np.array(p,float)*K);Y,X=np.mgrid[:a.shape[0],:a.shape[1]];d=np.clip((r*K-np.hypot(X-cx*K,Y-cy*K))/3+.5,0,1)
        cv2.imwrite(f'{OUT}/{k}_tail.png',np.dstack([bgr.clip(0,255),a*m*255]).astype(np.uint8));a=a*(1-m*(1-d))
    _save(n,bgr,a)
def up(x):return cv2.resize(x,None,fx=K,fy=K,interpolation=cv2.INTER_LANCZOS4)
for n in('sui','bibi','kim','mir','ast','cat','bibirun'):
    k=cv2.imread(f'{CUT}/k_{n}.png',-1);o=cv2.imread(f'{CUT}/c_{n}.png').astype(np.float64);a=k[...,3]/255.
    if n=='sui':          # 髪のすき間に残った紙の白を抜く
        H,W=a.shape;Y,X=np.mgrid[:H,:W];mx,mn=o.max(2),o.min(2);sat=mx-mn
        r=((X>143)&(X<203)&(Y<138)|(X>=203)&(Y<72)|(X<118)&(Y>170)&(Y<400)|(X>335)&(Y<400))&(sat<70)
        r&=~((X>335)&(X<375)&(Y>118)&(Y<168))
        aa=np.clip((255-mn)/150.,0,1);hair=np.clip((o-(1-aa[...,None])*252)/np.maximum(aa,.08)[...,None],0,255)
        a=np.where(r,a*np.where(aa<.12,0,aa),a);o=np.where(r[...,None],np.minimum(hair,o),o)
    # 縁の白をうすく落とす
    e=cv2.erode(a,np.ones((3,3)));a=np.clip(a*.45+e*.55,0,1);A=np.clip(up(a),0,1)
    if n not in C:save(n+'_oo',up(o),A);continue
    c=C[n];sk=np.array(c['skin'],float);mm=mask(o.shape,rot(*c['mouth']));base=skinfill(o,mm,sk)
    for ey in('oc' if c['eye'] else 'o'):
        b=base.copy();lay=o.copy()
        if ey=='c':
            for q in c['eye']:b=skinfill(b,mask(o.shape,rot(*q)),sk)
        B=up(b)
        if ey=='c':
            for l in c['lid']:B=curve(B,l,c['col'],2.6)
        cx,cy,ax,by,th=c['mouth'];M=cv2.GaussianBlur(mm,(0,0),.7);O=up(o)
        for mo in 'ohcnu':             # n=こまった口 u=おどろいた口
            sm=np.array(c['smile'],float);md=(sm[0]+sm[2])/2
            if mo=='c':R=curve(B,c['smile'],c['col'],1.7)
            elif mo=='n':R=curve(B,(sm[0]*.8+md*.2+[0,5],md+[1,0],sm[2]*.8+md*.2+[0,5]),c['col'],1.8)
            elif mo=='u':
                e=lambda a,b:cv2.GaussianBlur(mask(B.shape,rot(md[0]*K,(md[1]+4)*K,a*K,b*K,c['mouth'][4])),(0,0),.7)[...,None]
                k=c['mouth'][3]/19.;R=B*(1-e(7.5*k,9.5*k))+np.array(c['col'],float)*e(7.5*k,9.5*k);R=R*(1-e(5.6*k,7.6*k))+np.array((95,85,215.))*e(5.6*k,7.6*k)
            else:
                s=1 if mo=='o' else .52;px,py=(cx+by*.75*np.sin(th))*K,(cy-by*.75*np.cos(th))*K
                Rm=np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]]);T=Rm@np.diag([1 if s==1 else .92,s])@Rm.T;p=np.array([px,py]);T=np.hstack([T,(p-T@p)[:,None]])
                sz=(O.shape[1],O.shape[0]);w=cv2.warpAffine(up(M),T,sz).clip(0,1)[...,None];R=B*(1-w)+cv2.warpAffine(O,T,sz,flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*w
            save(f'{n}_{ey}{mo}',R,A)
# 背景: 昼・夕方(あかりの前)・夜(あかりがついた)
s=cv2.imread(f'{SRC}/setting.png').astype(np.float64);cv2.imwrite(f'{OUT}/room.jpg',s,[1,94]);cv2.imwrite(f'{OUT}/street.jpg',cv2.imread(f'{SRC}/sui-bibi.png'),[1,94])
H,W=s.shape[:2];Y,X=np.mgrid[:H,:W];win=cv2.GaussianBlur((((X-1385)/262.)**2+((Y-438)/285.)**2<1).astype(float),(0,0),4)
curt=cv2.GaussianBlur(((X>1525)&(X-1525>(Y-60)*.16-20)&(Y<800)).astype(float),(0,0),3);win*=1-curt
b,g_,r=s[...,0],s[...,1],s[...,2];moon=(((X-1392)**2+(Y-236)**2<66**2)&(r>200)&(b<190)).astype(float);moon=cv2.GaussianBlur(cv2.morphologyEx(moon,cv2.MORPH_CLOSE,np.ones((15,15))),(0,0),1.5)[...,None]
sky=s.mean(2,keepdims=True)*.35+s*.65;dusk=sky*np.array([.66,.40,.46])+np.array([44,18,26]);grad=np.clip((Y-250)/330.,0,1)[...,None];dusk=dusk*(1-grad*.35)+dusk*np.array([.85,1.12,1.65])*grad*.35
dusk=dusk*(1-moon)+np.minimum(255,s*1.04)*moon
dim=s*np.array([.60,.40,.42])+np.array([22,6,10])
lum=np.clip((r-168)/70,0,1)*np.clip((r-b-45)/80,0,1)*np.clip((g_-120)/70,0,1);gl=cv2.GaussianBlur(lum,(0,0),60);gl=np.clip(gl/gl.max()*1.25,0,1)
lit=s*np.array([.62,.76,.90])*(.62+.42*gl[...,None])+gl[...,None]*np.array([6,34,52])
w=win[...,None];cv2.imwrite(f'{OUT}/dusk.jpg',(dim*(1-w)+dusk*w).clip(0,255),[1,94]);cv2.imwrite(f'{OUT}/lit.jpg',(lit*(1-w)+dusk*w).clip(0,255),[1,94])
