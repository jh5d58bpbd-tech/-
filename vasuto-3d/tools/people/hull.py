# 設定画の四方向の輪郭から立体を起こし、絵をそのまま貼る
import sys,json,cv2,numpy as np
from scipy.ndimage import gaussian_filter,gaussian_filter1d
from skimage.measure import marching_cubes
import fast_simplification as fs
S='/tmp/claude-0/s/068880560709/scratchpad/hull/'; T=1.72; N=300; h=T/N
# L,R=腕の境目（正面の絵、高さ1000）。左右は絵の左右。dress=すその広がり。side=二枚目の横顔の向き
C={
'01':dict(id='aya',L=[(225,190),(300,185),(400,180),(450,170),(520,160),(740,166),(832,182)],R=[(225,330),(300,330),(400,338),(520,342),(740,340),(832,362)],Ro=[(225,352),(300,376),(430,425),(440,900),(832,900)],JL=[(172,255),(112,390),(52,468)],JR=[(342,255),(392,392),(438,488)],dress=1,left=1,ax=258),
'02':dict(id='neo',L=[(225,95),(300,92),(400,88),(470,85),(520,60),(592,60)],R=[(225,245),(300,238),(400,232),(480,232),(592,222)],Ro=[(225,900),(505,900),(520,256),(592,252)],dress=.6,left=1),
'03':dict(id='matsu',L=[(225,75),(400,75),(450,60),(520,45),(600,45)],R=[(225,222),(300,225),(400,230),(500,240),(600,240)],dress=1,left=1),
'04':dict(id='machi',L=[(200,90),(300,85),(400,95),(500,75),(605,60)],R=[(200,270),(300,285),(400,288),(500,295),(605,290)],dress=0,left=0),
'05':dict(id='hoshi',L=[(200,140),(300,145),(400,128),(500,115),(605,105)],R=[(200,320),(300,322),(400,342),(500,350),(605,352)],dress=0,left=0),
'06':dict(id='oto',L=[(205,115),(270,118),(330,110),(400,100),(500,75),(585,60)],R=[(205,283),(270,278),(330,280),(400,290),(500,310),(585,330)],dress=0,left=0),
'08':dict(id='cosmos',L=[(245,95),(300,92),(400,95),(500,80),(600,62),(655,60)],R=[(245,262),(300,270),(400,285),(500,300),(655,305)],dress=.8,left=0)}
k=sys.argv[1]; c=C[k]; im=[cv2.imread(S+f'{k}_{v}.png',-1) for v in range(4)]
if c['left']: im[1],im[3]=im[3],im[1]        # 1=右を向いた絵（-x側から）、3=左を向いた絵（+x側から）
def crop(m): ys=np.where((m[...,3]>120).sum(1)>2)[0]; return m[ys.min():ys.max()+1]
im=[crop(m) for m in im]; im=[cv2.resize(m,(round(m.shape[1]*1000/m.shape[0]),1000),interpolation=cv2.INTER_AREA) for m in im]
def low(m): a=(m[...,3]>120).astype(np.float32); return cv2.resize(a,(max(4,round(a.shape[1]*N/1000)),N),interpolation=cv2.INTER_AREA)>.5
M=[low(m) for m in im]
# 足もとに写りこんだ影を落とす
b_=int(N*.9); k_=np.ones((8,5),np.uint8)
for m_ in M: m_[b_:]=(cv2.morphologyEx(np.pad(m_[b_-12:],((0,8),(0,0)),mode='edge').astype(np.uint8),cv2.MORPH_OPEN,k_)>0)[12:-8]
pad=lambda a,cx,W: np.stack([np.interp(np.arange(-W,W)+cx,np.arange(a.shape[1]),r,left=0,right=0) for r in a.astype(float)])>.5
W=80; rows=lambda a:[(np.where(r)[0].min(),np.where(r)[0].max()) if r.any() else None for r in a]
f=M[0]; q=[]; 
Lb=np.interp(np.arange(N)/N*1000,[p[0] for p in c['L']],[p[1] for p in c['L']])*N/1000; Rb=np.interp(np.arange(N)/N*1000,[p[0] for p in c['R']],[p[1] for p in c['R']])*N/1000
y0,y1=int(c['L'][0][0]*N/1000),int(max(c['L'][-1][0],c['R'][-1][0])*N/1000); cx=c.get('ax',(Lb[y0]+Rb[y0])/2*1000/N)*N/1000
xx=np.arange(f.shape[1])[None,:]; yy=np.arange(N)[:,None]; band=(yy>=y0)&(yy<=y1); aL=f&band&(xx<Lb[:,None]); aR=f&band&(xx>Rb[:,None])
if 'Ro' in c: o=np.interp(np.arange(N)/N*1000,[p[0] for p in c['Ro']],[p[1] for p in c['Ro']])*N/1000; aR&=xx<=o[:,None]
core=f&~aL&~aR
# 袖や手の先が胴から離れて残ったら、その側の腕へ戻す。腕から離れて胴についている小片は胴へ
def parts(m): n,l,st_,ce=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=4); return [(st_[i,4],l==i,ce[i]) for i in range(1,n)]
q_=parts(core); big=max(a for a,_,_ in q_)
for a,m,ce in q_:
    if a<big*.5 and ce[1]<N*.84:
        core&=~m
        if ce[0]<cx: aL|=m
        else: aR|=m
for A_ in(aL,aR):
    q_=parts(A_); big=max(a for a,_,_ in q_)
    for a,m,ce in q_:
        t=cv2.dilate(m.astype(np.uint8),np.ones((3,3)))>0
        if a<big*.5 and (t&core).any() and not (ce[1]>N*.45): A_&=~m; core|=m
F=[pad(a,cx,W) for a in(core,aL,aR)]; full=pad(f,cx,W)
# 横：腰のまん中を z=0 に
sd=M[1]; r=[np.mean(np.where(sd[y])[0]) for y in range(int(N*.30),int(N*.62))]; feet=np.mean([np.mean(np.where(sd[y])[0]) for y in range(int(N*.90),int(N*.97)) if sd[y].any()]); c1=(np.mean(r)*.5+feet*.5) ; Sd=pad(sd,c1,W)
def align(a,ref):
    b=None
    for cxx in np.arange(a.shape[1]*.2,a.shape[1]*.8,.5):
        s=(pad(a,cxx,W)&ref).sum()/((pad(a,cxx,W)|ref).sum()); b=max(b or (0,0),(s,cxx))
    return b
bk=align(M[2],full[:,::-1]); s3=align(M[3],Sd[:,::-1]); CX=[cx,c1,bk[1],s3[1]]; print(c['id'],'後ろの一致 %.2f 横の一致 %.2f'%(bk[0],s3[0]),end=' ')
g=np.arange(-W,W); D=[ (rw[0]-W,rw[1]-W+1) if rw else (0,0) for rw in rows(Sd)]; za=gaussian_filter1d(np.array([d[0] for d in D],float),1.0); zb=gaussian_filter1d(np.array([d[1] for d in D],float),1.0)
def field(mask,kind):
    V=np.zeros((N,2*W,2*W),np.float32) # y,z,x
    tz=None
    for y in range(N):
        r=np.where(mask[y])[0]
        if not len(r): continue
        segs=np.split(r,np.where(np.diff(r)>1)[0]+1)
        for s in segs:
            if len(s)<2 and kind!='core': pass
            a,b=s[0]-W,s[-1]-W+1; w=(b-a)/2; m=(a+b)/2; dz=(zb[y]-za[y])/2; cz=(za[y]+zb[y])/2; t=y/N
            if kind=='core':
                main=(a<=0<=b) or t>.86
                if not main: 
                    d2=min(dz,1.35*w+3); dz=d2 if t>.5 else min(dz,1.2*w+3)
                    if t<.5: cz=min(cz,cz)
            else: d2=min(dz,.95*w+1.5,13); cz=np.mean(D[int(N*.3)])*.6+cz*.4; dz=d2
            P=2.25 if t>.17 else 2.05; u=np.abs((g+.5-m)/max(w,.8))**P; v=np.abs((g+.5-cz)/max(dz,.8))**P; q=1-(u[None,:]+v[:,None]); V[y]=np.maximum(V[y],np.clip(q*min(w,dz)*.5+.5,0,1))
    return gaussian_filter(V,(1.1,.9,.9))
out=[]
for mk,kind in zip(F,('core','armL_','armR_')):
    V=np.pad(field(mk,kind),((2,2),(0,0),(0,0))); v,fc,_,_=marching_cubes(V,.42); v[:,0]-=2; p=np.stack([(v[:,2]-W+.5)*h,(N-v[:,0]-.5)*h,(v[:,1]-W+.5)*h],1); fc=fc[:,::-1]; tgt=15000 if kind=='core' else 4200; p,fc=fs.simplify(p.astype(np.float32),fc.astype(np.int32),target_count=min(tgt,len(fc)-1)); out.append((p,fc,kind))
# 骨。人物の左＝+x（正面の絵では右）
Y=lambda t:(1-t/1000)*T; X=lambda x:(x*N/1000-cx)*h; zm=lambda y:float((za[int(np.clip((1-y/T)*N,0,N-1))]+zb[int(np.clip((1-y/T)*N,0,N-1))])/2*h)
def arm(mask,J,sg):
    if J: return [(X(a),Y(b)) for a,b in J]
    ys=np.where(mask.any(1))[0]; a,b=ys[0],ys[-1]; o=[]
    for t in(.07,.47,.82): y=int(a+(b-a)*t); r=np.where(mask[max(a,y-2):y+3].any(0))[0]; o.append(((r.mean()-W+.5)*h,(N-y-.5)*h))
    return o
AR,AL=arm(F[1],c.get('JL'),-1),arm(F[2],c.get('JR'),1); sh=(c['L'][0][0]-22)
neck=Y({'01':200,'02':188,'03':195,'04':175,'05':172,'06':175,'08':205}[k]); hip=Y(490); wst=Y(400); knee=Y(715); ank=Y(925); lx=.085
ro=np.where(F[0][int(N*.8)])[0]; segs=np.split(ro,np.where(np.diff(ro)>2)[0]+1); 
lx=float(np.clip(abs(segs[-1].mean()-segs[0].mean())/2*h,.06,.14)) if len(segs)>1 else .08
az=zm(Y(330))*.7; bind={'hips':(0,Y(455),zm(Y(455))*.5),'spine':(0,wst,zm(wst)*.5),'head':(0,neck,zm(neck)),'skirt':(0,hip,-.06),'hair':(0,Y(60),-.08),'saya':(.15,Y(440),0)}
for s,A in(('L',AL),('R',AR)): bind['arm'+s]=(*A[0],az); bind['fore'+s]=(*A[1],az); bind['hand'+s]=(*A[2],az+.01)
for s,g_ in(('L',1),('R',-1)): bind['leg'+s]=(g_*lx,hip+.03,zm(hip)*.5); bind['shin'+s]=(g_*lx,knee,zm(knee)); bind['foot'+s]=(g_*lx,ank,zm(ank))
bind['blade']=(AR[2][0],AR[2][1]-.04,az+.04)
NM=['hips','spine','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','blade','skirt','hair','saya']; ix={n:i for i,n in enumerate(NM)}
st=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
P_,I_,W_,K_=[],[],[],[]; o=0
for p,fc,kind in out:
    w=np.zeros((len(p),19)); x,y,z=p.T
    if kind=='core':
        hd=st(neck-.05,neck+.03,y); hd=np.where((z<zm(neck)-.05)&(y<neck),hd*.5,hd); lg=1-st(hip-.13,hip+.05,y); sp=st(wst-.10,wst+.05,y); s_=.022+.075*c['dress']; l=1/(1+np.exp(-np.clip(x/s_*2.2,-30,30))); body=1-lg; w[:,2]=hd; r_=1-hd; w[:,1]=r_*sp*body; w[:,0]=r_*(1-sp)*body
        kn=(1-st(knee-.09,knee+.07,y))*(1-.62*c['dress']); an=(1-st(ank-.03,ank+.05,y))
        if c['dress']>=1: an=an*0
        for q,s in((l,'L'),(1-l,'R')): w[:,ix['leg'+s]]=lg*q*(1-kn); w[:,ix['shin'+s]]=lg*q*kn*(1-an); w[:,ix['foot'+s]]=lg*q*kn*an
        e_=min(c['L'][-1][0]+(0 if c['dress']==1 else 75),700); side=1-.95*st(Y(c['L'][0][0])+.03,Y(c['L'][0][0])-.03,y)*st(Y(e_)-.03,Y(e_)+.05,y); 
    else:
        s,A=('R',AR) if kind=='armL_' else ('L',AL); A=np.array(A); d1=A[1]-A[0]; t1=((p[:,:2]-A[1])@d1)/np.linalg.norm(d1); d2=A[2]-A[1]; t2=((p[:,:2]-A[2])@d2)/np.linalg.norm(d2); a=st(-.07,.07,t1); b=st(-.02,.035,t2); t0=((p[:,:2]-A[0])@d1)/np.linalg.norm(d1); sp=1-st(-.07,.02,t0); w[:,1]=sp*.6; r_=1-w[:,1]; w[:,ix['arm'+s]]=r_*(1-a); w[:,ix['fore'+s]]=r_*a*(1-b); w[:,ix['hand'+s]]=r_*a*b; side=np.ones(len(p))
        if c['dress']==1 and k=='01': lo_=st(A[2][1]+.02,A[2][1]-.12,y)*.6; ix_=[ix['arm'+s]]; w*=(1-lo_)[:,None]; w[:,ix['arm'+s]]+=lo_*.55; w[:,1]+=lo_*.45
    od=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,od,1); ww/=ww.sum(1,keepdims=True)
    e1=p[fc[:,1]]-p[fc[:,0]]; e2=p[fc[:,2]]-p[fc[:,0]]; fnn=np.cross(e1,e2); nn=np.zeros_like(p); [np.add.at(nn,fc[:,j],fnn) for j in range(3)]; nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
    if (nn*(p-p.mean(0))).sum()<0: fc=fc[:,::-1]; nn=-nn
    wind=(st(.55,.0,-(y-1.2)) if 0 else np.clip((hip-y)/hip,0,1)*c['dress']*.6 if kind=='core' else np.zeros(len(p))); wind=np.where((kind=='core')&(z<-.09)&(y>hip)&(y<neck+.1),.35,wind)
    P_.append(np.hstack([p,nn,side[:,None],wind[:,None] if np.ndim(wind) else np.zeros((len(p),1))])); I_.append(fc+o); W_.append(ww); K_.append(od); o+=len(p)
P=np.vstack(P_).astype(np.float32); I=np.vstack(I_).astype(np.uint32); K=np.vstack(K_).astype(np.uint8); Wt=np.round(np.vstack(W_)*255).astype(np.uint8)
# 絵。四方向を横にならべる。ふちの外へ色をのばす
AW,AH=512,1024; A=np.zeros((AH,AW*4,3),np.uint8); sc=(AH-24)/1000
def spread(m):
    a=m[...,3]/255.; f=m[...,:3].astype(np.float32); d=cv2.erode((a>.93).astype(np.uint8),np.ones((5,5)))>0; o=f.copy(); acc=f*d[...,None]; ww=d.astype(np.float32)
    for s in(1.2,2.5,6,16,50): b=cv2.GaussianBlur(acc,(0,0),s); cc=cv2.GaussianBlur(ww,(0,0),s); u=(~d)&(cc>.004); o[u]=(b/np.maximum(cc,1e-5)[...,None])[u]; d=d|u
    return o
for v in range(4):
    m=spread(im[v]); cxp=CX[v]*1000/N; Mx=np.float32([[sc,0,AW/2-cxp*sc],[0,sc,12]]); A[:,v*AW:(v+1)*AW]=cv2.warpAffine(m,Mx,(AW,AH),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
from PIL import Image
Image.fromarray(A[...,::-1]).save(S+f'out/{c["id"]}.webp',quality=88,method=5)
q=np.zeros(len(P),dtype=[('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]); q['p']=np.round(P[:,:3]/2*32767); q['n']=np.round(P[:,3:6]*127); q['s']=np.round(np.clip(P[:,6]*.5,0,1)*255); q['k']=K; q['w']=Wt; q['a']=np.clip(P[:,7]*255,0,255)
hd=json.dumps({'v':len(P),'i':len(I)*3,'bind':{n:[round(float(t),4) for t in bind[n]] for n in NM},'px':[(AH-24)/T/AW,(AH-24)/T/AH,12/AH]}).encode(); hd+=b' '*(-len(hd)%4)
import zlib; open(S+f'out/{c["id"]}.bin','wb').write(np.uint32(len(hd)).tobytes()+hd+zlib.compress(q.tobytes()+(I.astype('<u2') if len(P)<65536 else I).tobytes(),9)); print('点',len(P),'面',len(I))
np.savez(S+f'out/{c["id"]}.npz',P=P,I=I,K=K,W=Wt,A=A,b=json.dumps(bind))
