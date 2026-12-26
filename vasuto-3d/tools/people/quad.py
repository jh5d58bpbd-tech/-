# 犬と猫。横の絵を主にして、正面と後ろの幅を合わせる
import sys,json,cv2,numpy as np,glob,zlib
from scipy.ndimage import gaussian_filter,distance_transform_edt
from skimage.measure import marching_cubes
import fast_simplification as fs
from PIL import Image
S='/tmp/claude-0/s/068880560709/scratchpad/'; N=250; k=sys.argv[1]
def crop(m): ys=np.where((m[...,3]>120).sum(1)>1)[0]; m=m[ys.min():ys.max()+1]; return cv2.resize(m,(round(m.shape[1]*1000/m.shape[0]),1000),interpolation=cv2.INTER_CUBIC)
if k=='cat':
    T=1.08; im=[crop(cv2.imread(S+f'hull/07_{v}.png',-1)) for v in range(4)]; q=1000/700; cf,cb=142*q,137*q; f=im[0][...,3]>120; yy,xx=np.mgrid[0:1000,0:f.shape[1]]; f&=~((xx>248*q)&(yy>335*q)); wide=f; cs=300*q
    tail=[(0,100),(235,100),(235,225),(150,240),(128,300),(118,340),(96,372),(60,385),(0,385)]; legF=([(505,350),(600,382),(700,385)],[(505,492),(560,462),(610,460),(640,478),(700,478)]); legH=([(505,60),(700,60)],[(505,262),(560,218),(600,168),(640,190),(700,192)]); belly=520; neck=(405,270); ear=(415,90); tl=(125,330); fx,hx=(425,135); lx=.115; col=0
else:
    T=1.0; q=1; src=open(S+'v2/matte.py').read().split('R=json')[0]; exec(src); T=1.0
    t=cv2.imread(glob.glob(S+'in7/*/01*')[0]); s_=cv2.imread(S+'cut2/fdog.png',-1)
    def dog(x0,x1,y0,y1,cut):
        c=cv2.resize(t[y0:y1,x0:x1],None,fx=6,fy=6,interpolation=cv2.INTER_CUBIC); hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV); a=isn(c); a=np.where((hsv[...,1]>95)&(hsv[...,2]>70),np.maximum(a,.9),a*(hsv[...,2]>26)); a=(cv2.GaussianBlur(a.astype(np.float32),(0,0),2)*255).clip(0,255).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats((a>120).astype(np.uint8)); i=1+np.argmax(st[1:,4]); return np.dstack([c,a*cv2.dilate((l==i).astype(np.uint8),np.ones((3,3)))])
    A,B=dog(60+28,60+116,388,528,0),dog(752,832,388,530,0); im=[crop(A),crop(s_),crop(B),crop(s_)[:,::-1]]; 
    def tone_(m,ref):
        L=lambda x:cv2.cvtColor(x[...,:3],cv2.COLOR_BGR2LAB).astype(np.float32); a,r=L(m),L(ref); ma,mr=m[...,3]>200,ref[...,3]>200
        for c in range(3): a[...,c]=(a[...,c]-a[ma][:,c].mean())*(min(1.35,r[mr][:,c].std()/a[ma][:,c].std()) if c==0 else 1)+(r[mr][:,c].mean()*.85+a[ma][:,c].mean()*.15)
        return np.dstack([cv2.cvtColor(a.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR),m[...,3]])
    im[0],im[2]=tone_(im[0],im[1]),tone_(im[2],im[1]); cv2.imwrite(S+'qj.png',np.hstack([m[...,:3]*(m[...,3:]>120) for m in im])); wide=(im[2][...,3]>120)[:,::-1]; r=np.where(wide[350:600].any(0))[0]; cw=(r.min()+r.max())/2; cb=wide.shape[1]-cw; r=np.where(im[0][...,3][150:330].max(0)>120)[0]; cf=(r.min()+r.max())/2-8; cs=440
    tail=[(0,270),(250,270),(250,420),(215,470),(165,500),(120,520),(0,520)]; legF=([(700,515),(1000,530)],[(700,850),(790,742),(1000,745)]); legH=([(700,0),(1000,0)],[(700,340),(790,205),(1000,190)]); belly=770; neck=(620,420); ear=(700,120); tl=(150,455); fx,hx=(640,100); lx=.13
if k=='cat': cw=cf
h=T/N; W=130; pt=lambda P:np.array([[a*q,b*q] for a,b in P],np.int32)
sd=im[1][...,3]>120; yy,xx=np.mgrid[0:1000,0:sd.shape[1]]; tm=np.zeros(sd.shape,np.uint8); cv2.fillPoly(tm,[pt(tail)],1); tail_=sd&(tm>0)
ln=lambda P:np.interp(np.arange(1000),[a*q for a,b in P],[b*q for a,b in P])[:,None]
by=belly*q; Lf=sd&(yy>by-40)&(xx>=ln(legF[0]))&(xx<=ln(legF[1])); Lh=sd&(yy>by-40)&(xx>=ln(legH[0]))&(xx<=ln(legH[1])); body=sd&~tail_&(yy<by+12)
def pad(a,cx):
    b=np.zeros((N,2*W),np.float32); s=N/1000; M=np.float32([[s,0,W-cx*s],[0,s,0]]); return cv2.warpAffine(a.astype(np.float32),M,(2*W,N),flags=cv2.INTER_AREA)>.5
g=np.arange(-W,W)+.5
def seg(r): r=np.where(r)[0]; return [] if not len(r) else [((s[0]+s[-1]+1)/2-W,(s[-1]+1-s[0])/2) for s in np.split(r,np.where(np.diff(r)>1)[0]+1)]
wf=pad(wide,cw); wf=wf|wf[:,::-1] if k=='moku' else wf
def fld(sm,legs=False):
    V=np.zeros((N,2*W,2*W),np.float32)
    for y in range(N):
        fs_=seg(wf[y]); ss=seg(sm[y])
        if legs:
            a=[s for s in fs_ if abs(s[0])>2 and s[1]>3]; 
            if len(a)<2: a=[(-lx/h,.075/h),(lx/h,.075/h)]
            a=[(np.sign(c)*max(abs(c),lx/h*.8),min(w,.095/h)) for c,w in a]; fs_=a
        for m,w in fs_:
            for c,d in ss:
                w2,d2=w,d
                if not legs and y<N*(.15 if k=='cat' else 0): d2=min(d,w*1.0) 
                if not legs and k=='cat' and y>N*.40: w2=min(w,.17/h)
                P=2.3; u=np.abs((g-m)/max(w2,.8))**P; v=np.abs((g-c)/max(d2,.8))**P; V[y]=np.maximum(V[y],np.clip((1-(u[None,:]+v[:,None]))*min(w2,d2)*.5+.5,0,1))
    return gaussian_filter(V,(1.0,.9,.9))
def infl(sm,R):
    D=distance_transform_edt(sm); R=max(D.max(),1); t=np.sqrt(np.clip(D*(2*R-D),0,None)); V=np.clip(t[:,:,None]-np.abs(g)[None,None,:]+.5,0,1).astype(np.float32); return gaussian_filter(V,.8)
out=[]
for V,tg,kd in((fld(pad(body,cs)),13000,'body'),(fld(pad(Lf,cs),True),3600,'F'),(fld(pad(Lh,cs),True),3600,'H'),(infl(pad(tail_,cs),0),3000,'tail')):
    v,fc,_,_=marching_cubes(np.pad(V,((2,2),(0,0),(0,0))),.42); v[:,0]-=2; p=np.stack([(v[:,2]-W+.5)*h,(N-v[:,0]-.5)*h,(v[:,1]-W+.5)*h],1); p,fc=fs.simplify(p.astype(np.float32),fc[:,::-1].astype(np.int32),target_count=min(tg,len(fc)-1)); out.append((p,fc,kd))
NM=['hips','spine','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','blade','skirt','hair','saya']; ix={n:i for i,n in enumerate(NM)}
Z=lambda x:(x*q-cs)/1000*T; Y=lambda y:(1-y*q/1000)*T; nk=(0,Y(neck[1]),Z(neck[0])); u=belly*q
b={'hips':(0,(1-(u-120)/1000)*T,Z(hx)+.1),'spine':(0,(1-(u-140)/1000)*T,Z((fx+hx)/2)),'head':nk,'hair':(0,Y(ear[1]),Z(ear[0])),'skirt':(0,Y(tl[1]),Z(tl[0])),'blade':(0,nk[1],nk[2]+.2),'saya':(0,.6,0)}
for s,g_ in(('L',1),('R',-1)):
    for a,z,n in(('arm',Z(fx),('arm','fore','hand')),('leg',Z(hx),('leg','shin','foot'))): b[n[0]+s]=(g_*lx,.40*T,z); b[n[1]+s]=(g_*lx,.22*T,z); b[n[2]+s]=(g_*lx,.07*T,z)
st=lambda a,b_,x:np.clip((x-a)/(b_-a),0,1)**2*(3-2*np.clip((x-a)/(b_-a),0,1)); o=0; Ps,Is,Ks,Ws=[],[],[],[]
for p,fc,kd in out:
    x,y,z=p.T; w=np.zeros((len(p),19)); side=np.ones(len(p)); wind=np.zeros(len(p))
    if kd=='body': 
        r=(z-nk[2])*.55+(y-nk[1])*.85; hd=st(-.09,.07,r); hp=st(.12,-.16,-(-z-0)) if 0 else 1-st(Z(hx)+.05,Z(fx)-.12,z); w[:,2]=hd; w[:,0]=(1-hd)*hp; w[:,1]=(1-hd)*(1-hp); side=np.where((y<nk[1]-.05)&(z<Z(fx)),1.8,1.)
    elif kd=='tail': w[:,ix['skirt']]=1; wind=np.clip((y-b['skirt'][1])*.25,0,.2)
    else:
        n=('arm','fore','hand') if kd=='F' else ('leg','shin','foot'); up=st(.42*T,.52*T,y); e=st(.27*T,.17*T,-(-y)) if 0 else 1-st(.17*T,.27*T,y); f_=1-st(.05*T,.10*T,y)
        for s,m in(('L',x>0),('R',x<=0)): w[:,ix[n[0]+s]]=m*(1-up)*(1-e); w[:,ix[n[1]+s]]=m*(1-up)*e*(1-f_); w[:,ix[n[2]+s]]=m*(1-up)*e*f_
        w[:,1 if kd=='F' else 0]+=up; side[:]=1.4
    od=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,od,1); ww/=ww.sum(1,keepdims=True)+1e-9
    fnn=np.cross(p[fc[:,1]]-p[fc[:,0]],p[fc[:,2]]-p[fc[:,0]]); nn=np.zeros_like(p); [np.add.at(nn,fc[:,j],fnn) for j in range(3)]; nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
    if (nn*(p-p.mean(0))).sum()<0: fc=fc[:,::-1]; nn=-nn
    Ps.append(np.hstack([p,nn,(side/2)[:,None],wind[:,None]])); Is.append(fc+o); Ks.append(od); Ws.append(ww); o+=len(p)
P=np.vstack(Ps).astype(np.float32); I=np.vstack(Is); K=np.vstack(Ks).astype(np.uint8); Wt=np.round(np.vstack(Ws)*255).astype(np.uint8)
AW,AH=1024,1024 ; sc=.62 if k=='moku' else (AH-24)/1000; sc=(AW-20)/max(m.shape[1] for m in im); sc=min(sc,(AH-24)/1000); AH=round(1000*sc+24)
def spread(m):
    a=m[...,3]/255.; f=m[...,:3].astype(np.float32); d=a>.93; o=f.copy(); acc=f*d[...,None]; ww=d.astype(np.float32)
    for s in(1.2,2.5,6,16,50): bb=cv2.GaussianBlur(acc,(0,0),s); cc=cv2.GaussianBlur(ww,(0,0),s); u_=(~d)&(cc>.004); o[u_]=(bb/np.maximum(cc,1e-5)[...,None])[u_]; d=d|u_
    return o
A=np.zeros((AH,AW*4,3),np.uint8); CX=[cf,cs,cb,im[3].shape[1]-cs]
for v in range(4): A[:,v*AW:(v+1)*AW]=cv2.warpAffine(spread(im[v]),np.float32([[sc,0,AW/2-CX[v]*sc],[0,sc,12]]),(AW,AH),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
A=cv2.resize(A,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); Image.fromarray(A[...,::-1]).save(S+f'hull/out/{k}.webp',quality=88,method=5)
qz=np.zeros(len(P),dtype=[('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]); qz['p']=np.round(P[:,:3]/2*32767); qz['n']=np.round(P[:,3:6]*127); qz['s']=np.round(np.clip(P[:,6],0,1)*255); qz['k']=K; qz['w']=Wt; qz['a']=np.clip(P[:,7]*255,0,255)
hd=json.dumps({'v':len(P),'i':len(I)*3,'bind':{n:[round(float(t_),4) for t_ in b[n]] for n in NM},'px':[1000*sc/T/AW,1000*sc/T/AH,12/AH]}).encode(); hd+=b' '*(-len(hd)%4)
open(S+f'hull/out/{k}.bin','wb').write(np.uint32(len(hd)).tobytes()+hd+zlib.compress(qz.tobytes()+I.astype('<u2').tobytes(),9)); print(k,len(P),len(I),A.shape,[tuple(np.round(p.min(0),2))+tuple(np.round(p.max(0),2)) for p,_,_ in out])
