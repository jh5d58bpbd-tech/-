# 面を減らし、骨の重みを付け、一枚の絵へ焼く
import sys,pickle,json,zlib,time; from ko import *; from spec import SP; import fast_simplification as fs,xatlas; from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt; from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as ccs; t0=time.time()
k=sys.argv[1]; RES=int(sys.argv[2]) if len(sys.argv)>2 else 2048; c=SP[k]; d=pickle.load(open(D+f'vol_{k}.pkl','rb')); M,VV,C,EYE,g=d['M'],d['V'],d['C'],d['EYE'],d['g']; T=1.72; u=T/2400; h=T/600; W=150; lz=np.load(D+f'lab_{k}.npz'); LB=lz['L']; IM=[cv2.imread(f'{D}W{k}_{v}.png',-1) for v in range(4)]; Y=lambda p:(2400-np.asarray(p,float))*u; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def big(p,f,r=.02):
    n,l=ccs(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(len(p),)*2)); s=np.bincount(l[f[:,0]],minlength=n); return f[s[l[f[:,0]]]>s.max()*r]
def smooth(p,f,it):
    e=np.unique(np.sort(np.vstack([f[:,:2],f[:,1:],f[:,[2,0]]]),1),axis=0); A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(p),)*2).tocsr(); dg=np.asarray(A.sum(1)).clip(1)
    for i in range(it):
        for l in(.5,-.52): p=p+l*(A@p/dg-p)
    return p
TG=dict(phones=3600,specs=2600,bun=1200,bow=2400,lock=900,drops=1400,charm=1600,palmR=900,palmL=900,pine=6500,city=7500,ant=9999,head=9000,hair=7000,core=9000,armR=3000,armL=3000,orn=1200,legR=1600,legL=1600); TG.update(c.get('tris',{})); SM=dict(head=0,hair=12,core=14,orn=4,city=0,ant=0,pine=0,specs=0,phones=3,bun=6,bow=8,lock=2,drops=2,charm=0,palmR=2,palmL=2); DN=dict(head=2.3,orn=1.6,specs=2,phones=1.4); DN.update(c.get('dens',{}))
J=c['joints']; X=lambda p:(p-C[0])*u; za,zb=d['za'],d['zb']; zm=lambda py:float((za[int(py/4)]+zb[int(py/4)])/2); az=lambda py,s:zm(py)
nk,hp_,ws,kn,an=[J[i] for i in('neck','hip','waist','knee','ank')]; hip=float(Y(hp_)); neck=float(Y(nk)); wst=float(Y(ws)); knee=float(Y(kn)); ank=float(Y(an)); lx=J.get('lx',.085)
bind={'hips':(0,float(Y(hp_-90)),zm(hp_-90)*.5),'spine':(0,wst,zm(ws)*.5),'head':(0,neck,zm(nk)),'skirt':(0,hip,-.06),'hair':(0,T-.103,-.08),'saya':(.15,float(Y(hp_-120)),0)}
A={}
for s in 'RL':
    q=[(X(a),float(Y(b))) for a,b in J[s]]; Vm=VV['arm'+s]; zz=[]
    for x,y in q: iy=int(np.clip((T-y)/h,0,599)); r=np.where((Vm[iy]>.5).any(1))[0]; zz.append(float(g[r].mean()) if len(r) else 0.)
    A[s]=np.array(q); 
    for n,(x,y),z in zip(('arm','fore','hand'),q,zz): bind[n+s]=(float(x),float(y),z)
for s,g_ in(('L',1),('R',-1)): l=J.get('l'+s,(g_*lx,g_*lx,g_*lx)); bind['leg'+s]=(l[0],hip+.03,zm(hp_)*.5); bind['shin'+s]=(l[1],knee,J.get('kz',zm(kn)*.6)); bind['foot'+s]=(l[2],ank,J.get('az',0.))
bind['blade']=(bind['handR'][0],bind['handR'][1]-.04,bind['handR'][2]+.04)
NM=['hips','spine','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','blade','skirt','hair','saya']; ix={n:i for i,n in enumerate(NM)}
P_,N_,F_,W_,PI,WI=[],[],[],[],[],[]; names=list(M); o=0; dress=c['dress']
for pi,n in enumerate(names):
    p,f=M[n]; f=big(p,f) if n not in('head','ant') else f; p,f,_=compact(p,f)
    if n!='head': p=smooth(p,f,0 if n=='orn' and c.get('orn')=='cross' else SM.get(n,8))
    hiN=vnorm(p,f); hp=p.copy(); tg=TG.get(n,2000)
    if n=='head' and len(f)>tg and not c.get('nohead') and not c.get('headmesh'): # 顔の前側（目鼻口あご）は、軽くするとき細かさを多めに残す
        hz=np.load(D+f'head_{k}.npz'); L_=hz['LM']; ky=Y(np.array([L_[152,1]+40,L_[152,1]+6,L_[2,1]-22,L_[9,1],L_[9,1]-60])); py_=np.array([-1.,ky[0],ky[1],ky[2],ky[3],ky[4],3.]); gy_=np.cumsum(np.r_[0,np.diff(py_)*np.array([1,1.4,2.2,1.6,1.2,1.])]); z0_=float(np.quantile(p[:,2],.55)); pz_=np.array([-2.,z0_,z0_+.03,2.]); gz_=np.cumsum(np.r_[0,np.diff(pz_)*np.array([1,1.6,2.4])])
        p=np.c_[p[:,0]*1.15,np.interp(p[:,1],py_,gy_),np.interp(p[:,2],pz_,gz_)]; p,f=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_count=int(tg),agg=2); p=p.astype(float); f=np.asarray(f); p=np.c_[p[:,0]/1.15,np.interp(p[:,1],gy_,py_),np.interp(p[:,2],gz_,pz_)]
    elif len(f)>tg: p,f=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_count=tg,agg=2 if n in('head','city') else 5); p=p.astype(float); f=np.asarray(f)
    if n=='head' and c.get('mouth',1) and not c.get('nohead') and not c.get('headmesh'): # 唇のすき間の奥に、うすい当て布を入れて、向こう側が透けないように
        hz=np.load(D+f'head_{k}.npz'); L_=hz['LM']; hv=hz['V'][:int(hz['ne'])]; xs_=np.linspace(L_[78,0]+1.5,L_[308,0]-1.5,15); ly_=np.interp(xs_,[L_[78,0],(L_[13,0]+L_[14,0])/2,L_[308,0]],[L_[78,1],(L_[13,1]+L_[14,1])/2,L_[308,1]]); X_=(xs_-C[0])*u; Y_=Y(ly_)
        zz_=np.array([hv[(np.abs(hv[:,0]-x_)<.003)&(np.abs(hv[:,1]-y_)<.006)&(hv[:,2]>0)][:,2].max() for x_,y_ in zip(X_,Y_)])-.0022; zz_=np.minimum(zz_,np.r_[zz_[1:],zz_[-1]]); zz_=np.minimum(zz_,np.r_[zz_[0],zz_[:-1]])
        b_=len(p); r_=np.vstack([np.c_[X_,Y_+.0035,zz_-.001],np.c_[X_,Y_-.0035,zz_-.001]]); q_=np.array([t_ for i_ in range(14) for t_ in((i_+15,i_+16,i_),(i_+16,i_+1,i_))])+b_; p=np.vstack([p,r_]); f=np.vstack([f,q_])
    p,f,_=compact(p,f); nn=hiN[cKDTree(hp).query(p)[1]]; x,y,z=p.T; w=np.zeros((len(p),19)); wind=np.zeros(len(p))
    # 重なる所の向きを、くっつけた形の向きにそろえる
    grp=('core','armR','armL')+(('legR','legL') if 'autolegs' in c else ())
    grp=tuple(m for m in grp if m in VV)
    if n in grp:
        ot=[VV[m] for m in grp if m!=n]; O=gaussian_filter(np.maximum.reduce(ot),2.5); U=gaussian_filter(np.maximum.reduce(ot+[VV[n]]),4.0); q=np.stack([(T-y)/h-.5,z/h+W-.5,x/h+W-.5]); near=np.clip((map_coordinates(O,q,order=1)-.02)*5,0,1); G=np.stack([-map_coordinates(gu,q,order=1) for gu in np.gradient(U)],1)[:,[2,0,1]]*[1,-1,1]; G/=np.linalg.norm(G,axis=1,keepdims=True)+1e-9; up=ss(Y(c.get('sh0',900)),Y(c.get('sh0',900)-150),y); up=np.maximum(up,(np.abs(y-Y(c['autolegs']['top']))<.075)*1.) if 'autolegs' in c else up; near=(near*up)[:,None]; nn=nn*(1-near)+G*near; nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
    if n in('palmR','palmL'):
        s=n[-1]; a=A[s]; d2=a[2]-a[1]; f2=ss(-.02,.035,((p[:,:2]-a[2])@d2)/np.linalg.norm(d2)); w[:,ix['fore'+s]]=1-f2; w[:,ix['hand'+s]]=f2
    elif n in('armR','armL'):
        s=n[-1]; a=A[s]; d1=a[1]-a[0]; L1=np.linalg.norm(d1); t1=((p[:,:2]-a[1])@d1)/L1; d2=a[2]-a[1]; t2=((p[:,:2]-a[2])@d2)/np.linalg.norm(d2); f1=ss(-.07,.07,t1); f2=ss(-.02,.035,t2); t_=((p[:,:2]-a[0])@d1)/L1; sp=1-ss(-.07,.03,t_); w[:,1]=sp*.65; r=1-w[:,1]; w[:,ix['arm'+s]]=r*(1-f1); w[:,ix['fore'+s]]=r*f1*(1-f2); w[:,ix['hand'+s]]=r*f1*f2
        if n in c.get('tail',{}): a_,b_=c['tail'][n]; tl=(1-ss(float(Y(b_)),float(Y(a_)),y))[:,None]; bk_=((1-ss(-.03,.012,z-c.get('tailz',0)))*(1-ss(float(Y(1300)),float(Y(1060)),y)))[:,None]; tl=np.maximum(tl,bk_); w*=1-tl; w[:,ix['arm'+s]]+=tl[:,0]*.55; w[:,ix['spine']]+=tl[:,0]*.45; wind=tl[:,0]*.3 # 腕から垂れた布の先
    elif n in('head','orn','city','ant','specs','specs','phones','bun','pine','drops','lock','charm') or n in c.get('headparts',()): hd=ss(neck-.05,neck+.03,y); w[:,2]=hd; w[:,1]=1-hd
    elif n=='hair':
        hd=ss(neck-.10,neck+.03,y); dn=1-hd; w[:,2]=np.maximum(hd,.0); lo=ss(hip+.05,wst+.1,y); w[:,1]=dn*lo; w[:,0]=dn*(1-lo); wind=dn*.35*c.get('hairwind',1)
    elif n in('legR','legL') and 'autolegs' in c:
        s=n[-1]; lg=1-ss(hip-.13,hip+.05,y); l=1/(1+np.exp(-np.clip(x/.022*2.2,-30,30))); q=np.maximum(l if s=='L' else 1-l,1-ss(hip-.2,hip-.1,y)); kk=1-ss(knee-.09,knee+.07,y); aa=1-ss(ank-.03,ank+.05,y); o_='R' if s=='L' else 'L'; w[:,0]=1-lg; w[:,ix['leg'+s]]=lg*q*(1-kk); w[:,ix['shin'+s]]=lg*q*kk*(1-aa); w[:,ix['foot'+s]]=lg*q*kk*aa; w[:,ix['leg'+o_]]+=lg*(1-q)
    elif n in('legR','legL'):
        s=n[-1]; kk=1-ss(knee-.07,knee+.07,y); aa=1-ss(ank-.03,ank+.05,y); w[:,ix['leg'+s]]=1-kk; w[:,ix['shin'+s]]=kk*(1-aa); w[:,ix['foot'+s]]=kk*aa
    else:
        hd=ss(neck-.05,neck+.03,y); hd=np.where((z<zm(nk)-.05)&(y<neck),hd*.5,hd); lg=1-ss(hip-.13,hip+.05,y); sp=ss(wst-.10,wst+.05,y); s_=.022+.075*dress; l=1/(1+np.exp(-np.clip(x/s_*2.2,-30,30))); w[:,2]=hd; r=1-hd; w[:,1]=r*sp*(1-lg); w[:,0]=r*(1-sp)*(1-lg)
        kk=(1-ss(knee-.09,knee+.07,y))*(1-.62*dress); aa=(1-ss(ank-.03,ank+.05,y))*(dress<.7)
        for q,s in((l,'L'),(1-l,'R')): w[:,ix['leg'+s]]=lg*q*(1-kk)*r; w[:,ix['shin'+s]]=lg*q*kk*(1-aa)*r; w[:,ix['foot'+s]]=lg*q*kk*aa*r
        wind=np.clip((hip-y)/hip,0,1)*dress*.6
        # 腕が重なる肩の所は、体の側も同じ重みへ寄せる
    od=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,od,1); ww/=ww.sum(1,keepdims=True); P_.append(p); N_.append(nn); F_.append(f+o); W_.append(ww); PI.append(np.full(len(p),pi)); WI.append((od,wind)); o+=len(p)
P=np.vstack(P_); Nn=np.vstack(N_); F=np.vstack(F_); Wt=np.vstack(W_); part=np.concatenate(PI); K=np.vstack([a for a,_ in WI]); wind=np.concatenate([b for _,b in WI]); print('点',len(P),'面',len(F),'%.0f秒'%(time.time()-t0))
# どこからも見えない面を捨てる（中に重なった分）。腕を上げると見える所は残す
seen=np.zeros(len(F),bool); rg=np.random.default_rng(1); dirs=[(a,e) for e in(-50,-20,5,30,60) for a in range(0,360,24)]
keep=np.isin(part[F[:,0]],[names.index(n) for n in names if n in('ant','core','armR','armL','legR','legL')])
for a,e in dirs:
    a,e=np.radians([a,e]); r=np.array([np.cos(a),0,-np.sin(a)]); fw=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]); up=np.cross(fw,r); fb,_,_=raster(np.stack([600+P@r*620,650-(P@up-.86*up[1])*620],1),P@fw,F,1200,1300); seen[np.unique(fb[fb>=0])]=True
hf_=part[F[:,0]]==names.index('head') if 'head' in names else np.zeros(len(F),bool); hf_&=(P[F].mean(1)[:,2]>np.quantile(P[part==names.index('head')][:,2],.6)) if hf_.any() else hf_; print('顔の前で残す面',int((hf_&~seen).sum())); F=F[seen|keep|hf_]; print('見える面',len(F))
# 4 展開
sc=np.array([DN.get(names[i],1.0) for i in part]); sc=np.where((part==names.index('head'))&(P[:,1]<neck-.02),1.0,sc); at=xatlas.Atlas(); 
at.add_mesh((P*sc[:,None]).astype(np.float32),F.astype(np.uint32),Nn.astype(np.float32)); co=xatlas.ChartOptions(); co.max_iterations=2; co.normal_deviation_weight=1.6; co.max_cost=2.5; po=xatlas.PackOptions(); po.resolution=RES; po.padding=4; po.bilinear=True; po.create_image=False; po.bruteForce=False if hasattr(po,'bruteForce') else None
at.generate(co,po); vm,Fi,uv=at[0]; uv=np.asarray(uv); 
if uv.max()>2: uv=uv/[at.width,at.height]
Fi=Fi.astype(int); print('展開',at.chart_count,at.width,at.height,'使用率',at.utilization if not hasattr(at.utilization,'__len__') else at.utilization[0],'点',len(vm),'%.0f秒'%(time.time()-t0)); assert len(vm)<65536
np.savez(D+f'low_{k}.npz',P=P[vm],N=Nn[vm],F=Fi,uv=uv,W=Wt[vm],K=K[vm],wind=wind[vm],part=part[vm],names=np.array(names),bind=json.dumps({n:[round(float(t),4) for t in bind[n]] for n in NM})); print('済')
