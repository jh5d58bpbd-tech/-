"""ポーズ集(30体)の部品。使い方: pose_assets.py 切り抜き(sui1.png…)のフォルダ 出力先
体は p_名前.png、顔は口5種×目2種を並べた f_名前.png、置き場所は poses.json"""
import sys,os,json,shutil,cv2,numpy as np
SRC,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
SK=dict(sui=((190,222,253),(45,50,95),30,31),kim=((190,222,253),(60,60,150),0,0),mir=((45,85,180),(25,30,70),23,21),ast=((85,145,230),(25,30,75),21,20))
# 口(左はし,底,右はし), 目(左,右)
P=dict(sui1=(((261,311),(285,319),(307.5,311)),(231.5,253.5),(344,255)),sui3=(((305,320),(327.5,331),(348.5,322)),(276,257.5),(390,267.5)),
 sui4=(((340,305),(363.5,318),(386.5,312.5)),(315,245),(428.5,260)),sui5=(((259,306),(282.5,315.5),(305,306.5)),(231.5,252.5),(342.5,254)),
 kim1=(((205,255),(225,269),(242.5,265)),),kim3=(((240,255),(257.5,266.5),(276,260)),),kim4=(((381.5,263.5),(401,275.5),(418.5,270)),),
 mir1=(((238.5,252.5),(261.5,259),(285,252.5)),(222.5,205),(299,206.5)),mir3=(((263.5,245),(282.5,261),(302.5,261.5)),(263.5,200),(329,225)),
 mir4=(((220,228.5),(245,228.5),(261.5,214)),(194,190),(262.5,170)),mir5=(((318.5,232.5),(345,242.5),(367.5,237.5)),),
 ast1=(((275,216),(296,232.5),(318.5,217.5)),(261,172.5),(332.5,172.5)),ast2=(((223.5,249),(245,262.5),(265,244)),(205,209),(269,198.5)),
 ast3=(((371,210),(391,232.5),(411,221)),(366,165),(432.5,179)),ast4=(((241,221),(261,237),(283.5,218.5)),(227.5,176),(292.5,170)))
def poly(sh,p):
    m=np.zeros(sh[:2],np.uint8);cv2.fillPoly(m,[np.round(np.array(p)*16).astype(np.int32)],255,cv2.LINE_AA,4);return cv2.GaussianBlur(m/255.,(0,0),.6)
def ell(c,a,b,th,n=60):
    t=np.linspace(0,2*np.pi,n);x,y=a*np.cos(t),b*np.sin(t);C,S=np.cos(th),np.sin(th);return np.stack([c[0]+x*C-y*S,c[1]+x*S+y*C],1)
def fill(im,m,skin,tol):
    f=im;hole=m>.02;good=(np.abs(f-skin).max(2)<tol)&~hole;w=(good&(cv2.dilate(hole.astype(np.uint8),np.ones((17,17)))>0)).astype(float);num=np.zeros_like(f);den=np.zeros(hole.shape)
    for s in(4,9,18):
        a=cv2.GaussianBlur(w,(0,0),s);b=cv2.GaussianBlur(f*w[...,None],(0,0),s);q=10.**(-s/2);num+=b*q;den+=a*q
    F=num/np.maximum(den,1e-30)[...,None];M=cv2.GaussianBlur(m,(0,0),1.)[...,None];return f*(1-M)+F*M
def paint(im,m,col):return im*(1-m[...,None])+np.array(col,float)*m[...,None]
def bez(a,c,b,n=30):
    t=np.linspace(0,1,n)[:,None];a,b,c=map(np.array,(a,b,c));k=2*c-(a+b)/2;return (1-t)**2*a+2*t*(1-t)*k+t*t*b
def stroke(im,q,col,w):
    m=np.zeros(im.shape[:2]);n=len(q)
    for i in range(n-1):
        z=np.zeros(im.shape[:2],np.uint8);cv2.line(z,*[tuple(np.round(v*16).astype(int).tolist()) for v in(q[i],q[i+1])],255,max(1,round(w*(.5+.5*np.sin(np.pi*i/(n-2))))),cv2.LINE_AA,4);m=np.maximum(m,z/255.)
    return paint(im,cv2.GaussianBlur(m,(0,0),.5),col)
J={}
for w in('sui','bibi','kim','mir','ast','cat'):
    for j in range(1,6):
        n=f'{w}{j}';im=cv2.imread(f'{SRC}/{n}.png',-1);cv2.imwrite(f'{OUT}/p_{n}.png',im,[16,9]);J[n]=dict(w=im.shape[1],h=im.shape[0])
        if n not in P:continue
        skin,col,ex,ey=SK[w];skin=np.array(skin,float);(l,b,r),*eyes=P[n];l,b,r=(np.array(v,float) for v in(l,b,r));bgr=im[...,:3].astype(float)
        md=(l+r)/2;W=np.linalg.norm(r-l);u=(r-l)/W;v=np.array([-u[1],u[0]]);th=np.arctan2(u[1],u[0]);dip=np.dot(b-md,v)
        pts=[l,r,b]+[np.array(e)+d for e in eyes for d in((-ex-8,-ey-8),(ex+8,ey+8))];x0,y0=np.floor(np.min(pts,0)-[16,14]).astype(int);x1,y1=np.ceil(np.max(pts,0)+[16,W*.5+14]).astype(int);x1=min(x1,im.shape[1]);x0=max(0,x0)
        base=fill(bgr,poly(bgr.shape,ell(md+v*dip*.5,W*.62,max(9,abs(dip)*.7+7),th)),skin,70);T=[]
        for e in'oc':
            B=base;src=bgr
            if e=='c' and eyes:
                for c in eyes:
                    m=poly(bgr.shape,ell(c,ex,ey,th));B=fill(B,m,skin,60);src=fill(src,m,skin,60)
                for i,c in enumerate(eyes):
                    c=np.array(c);q=bez(c-u*ex*.72+v*2,c+v*(ey*.38),c+u*ex*.72+v*2);B=stroke(B,q,col,5 if w=='sui' else 4);src=stroke(src,q,col,5 if w=='sui' else 4)
            for mo in'ohcnu':
                if mo=='c':R=src
                elif mo=='n':R=stroke(B,bez(l+u*W*.16+v*dip*.8,md+v*dip*.1,r-u*W*.16+v*dip*.8),col,3)
                elif mo=='u':
                    c=md+v*dip*.8;R=paint(B,poly(B.shape,ell(c,W*.17,W*.21,th)),col);R=paint(R,poly(B.shape,ell(c,W*.17-2,W*.21-2,th)),(70,60,175))
                else:
                    k=.62 if mo=='o' else .33;a,z=l+u*W*.1,r-u*W*.1;top=bez(a,md+v*dip*.38,z);bot=bez(z,md+v*(dip*.38+W*k),a)
                    s=np.vstack([top,bot]);m=poly(B.shape,s);R=paint(B,m,(62,48,150));tg=poly(B.shape,ell(md+v*(dip*.38+W*k*.98),W*.27,W*k*.42,th))*m;R=paint(R,tg,(125,120,238));R=stroke(R,np.vstack([top,bot,top[:1]]),col,2)
                T.append(R[y0:y1,x0:x1])
        cv2.imwrite(f'{OUT}/f_{n}.png',np.vstack([np.hstack(T[:5]),np.hstack(T[5:])]).clip(0,255).astype(np.uint8),[16,9]);J[n].update(x=int(x0),y=int(y0),fw=int(x1-x0),fh=int(y1-y0))
json.dump(J,open(f'{OUT}/poses.json','w'))
