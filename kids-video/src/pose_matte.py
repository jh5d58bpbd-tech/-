import cv2,numpy as np,sys
from multiprocessing import Pool
def f(n):
    o=cv2.imread(f'ps/c_{n}.png').astype(np.float64);ai=cv2.imread(f'ps/k_{n}.png',-1)[...,3]/255.;who=n[:-1]
    mn=o.min(2);H,W=mn.shape;nw=(mn>236).astype(np.uint8);c,l,st,_=cv2.connectedComponentsWithStats(nw,connectivity=4)
    edge=set(l[0])|set(l[-1])|set(l[:,0])|set(l[:,-1]);edge.discard(0);bg=np.isin(l,list(edge))
    if who in('ast',):                       # 白い服は切り抜きAIの形を信じる
        bg=bg&(ai<.5)|(ai<.08)
    else:
        near=cv2.dilate(bg.astype(np.uint8),np.ones((31,31)))>0;lim=dict(sui=.55,mir=.9,kim=.2,bibi=1,cat=0)[who]
        for i in range(1,c):
            if i in edge or st[i][4]<12:continue
            m=l==i;y=st[i][1]+st[i][3]/2
            if (y<H*lim and near[m].any() and mn[m].mean()>240) or (ai[m].mean()<.4):bg|=m
    lo9=cv2.erode(o.max(2),np.ones((21,21)));Y=np.mgrid[:H,:W][0]
    if who in('sui','kim','mir'):bg&=~((cv2.erode(ai,np.ones((5,5)))>.9)&(lo9>(75 if who=='sui' else 60))&(mn<252.5))
    if who in('sui','mir','bibi'):           # 髪・そでのすき間の、少し暗い白
        g=((mn>200)&(o.max(2)-mn<24)&~bg).astype(np.uint8);c3,l3,s3,_=cv2.connectedComponentsWithStats(g,connectivity=4);nr=cv2.dilate(bg.astype(np.uint8),np.ones((41,41)))>0
        for i in range(1,c3):
            if s3[i][4]<14:continue
            m=l3==i
            if s3[i][1]+s3[i][3]/2<H*dict(sui=.56,mir=.75,bibi=.35)[who] and nr[m].mean()>.5 and np.median(lo9[cv2.dilate(m.astype(np.uint8),np.ones((9,9)))>0])<95:bg|=m
    if who=='mir':                         # 首と三つ編み・袖のすき間
        g=((mn>214)&(o.max(2)-mn<30)&~bg).astype(np.uint8);c3,l3,s3,_=cv2.connectedComponentsWithStats(g,connectivity=4)
        for i in range(1,c3):
            m=l3==i;q=s3[i][1]+s3[i][3]/2
            if s3[i][4]>110 and np.median(mn[m])>236 and q<H*.6:bg|=m;print(n,s3[i])
    fg=~bg;c,l2,st,_=cv2.connectedComponentsWithStats(fg.astype(np.uint8));big=st[1:,4].max();
    for i in range(1,c):
        if st[i][4]<big*.0006 and not n=='mir3':fg&=l2!=i
    bg=~fg;d=cv2.distanceTransform(fg.astype(np.uint8),cv2.DIST_L2,5);r=3.2 if who=='ast' else 5.5
    band=fg&(d<r);lo=cv2.erode(mn,np.ones((9,9)));al=np.clip((250-mn)/np.maximum(250-lo,40),0,1);al=np.clip(al*1.15-.06,0,1)
    al=np.where(lo9>105,np.maximum(al,np.clip((d-.8)/2.2,0,1)),al)
    if who in('ast',):al=np.clip((d-.6)/1.6,0,1)
    if who=='cat':al=np.maximum(al,np.clip((d-1)/2.5,0,1))
    if who in('sui','bibi','mir'):            # 黒い髪・毛のあいだに残った白
        sat=o.max(2)-mn;z=fg&(cv2.dilate(bg.astype(np.uint8),np.ones((25,25)))>0)&(sat<45)&(mn>95)&(lo9<62)&(Y<H*dict(sui=.52,bibi=1,mir=.75)[who])
        if who=='sui':z&=~((cv2.erode(ai,np.ones((15,15)))>.97)&(mn>170)&(cv2.erode(sat,np.ones((3,3)))<0))
        band|=z
    a=np.where(bg,0,np.where(band,al,1.))
    # 縁の色を、背景の白を引いた色にする
    F=np.where(band[...,None],np.clip((o-(1-a[...,None])*252)/np.maximum(a,.15)[...,None],0,255),o);F=np.where(band[...,None],np.minimum(F,o),F)
    if who=='sui':wi=band&(F.min(2)>105)&(F.max(2)-F.min(2)<55)&(Y<H*.56)&(lo9<105);a=np.where(wi,a*np.clip((150-F.min(2))/60,0,1),a)
    inner=(d>=r).astype(float);w=cv2.GaussianBlur(inner,(0,0),4);G=cv2.GaussianBlur(o*inner[...,None],(0,0),4)/np.maximum(w,1e-4)[...,None]
    ed=(a<.35)&(w>.01);F[ed]=G[ed]
    cv2.imwrite(f'pc/{n}.png',np.dstack([F,a*255]).clip(0,255).astype(np.uint8))
if __name__=='__main__':
    N=[f'{w}{j}' for w in('sui','bibi','kim','mir','ast','cat') for j in range(1,6)];Pool(3).map(f,N)
    for k,ws in enumerate((('sui','bibi','kim'),('mir','ast','cat'))):
        R=[]
        for w in ws:
            r=[]
            for j in range(1,6):
                q=cv2.imread(f'pc/{w}{j}.png',-1);a=q[...,3:]/255.;i=(q[...,:3]*a+np.array((90,200,120))*(1-a)).astype(np.uint8);s=min(520/i.shape[1],620/i.shape[0]);i=cv2.resize(i,None,fx=s,fy=s,interpolation=3);c=np.full((620,520,3),(90,200,120),np.uint8);c[:i.shape[0],:i.shape[1]]=i;r.append(c)
            R.append(np.hstack(r))
        cv2.imwrite(f'canva/cut{k+1}.jpg',np.vstack(R))
