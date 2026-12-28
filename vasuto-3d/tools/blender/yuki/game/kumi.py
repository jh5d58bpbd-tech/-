# ゲーム用の軽い体：形を部品ごとに作り、間引いて、骨を割り当て、色を焼く点を用意 → low.npz
import sys,json,numpy as np,time,cv2; from scipy.ndimage import gaussian_filter,binary_fill_holes; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes
import fast_simplification as fs; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; t0=time.time()
sys.argv=['x','st=3.6']; sys.path.insert(0,S+'f1'); sys.path.insert(0,S+'h5'); import katachi as K; from ko import vnorm
U=K.U
def mc(f): 
    f=gaussian_filter(np.broadcast_to(f,(len(K.x),len(K.y),len(K.z))).astype(np.float32),.7); f=np.pad(f,1,constant_values=9); v,t,_,_=marching_cubes(f,0); p=(v-1)*K.ST+[K.x[0],K.y[0],K.z[0]]; return fix(np.c_[(p[:,0]-1000)*U,1.72-p[:,1]*U,p[:,2]*U],t)
def fix(w,t): a,b,c=w[t[:,0]],w[t[:,1]],w[t[:,2]]; return w,(t if (a*np.cross(b,c)).sum()>0 else t[:,::-1])
def thin(v,f,n): v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=n,agg=3); return v.astype(float),f
I=np.load(S+'f1/iro.npz'); H=__import__('kubi').atama(S+'h5/yuki_head.npz'); km=np.load(S+'h5/kami.npz'); hm=np.load(S+'f1/himo.npz'); L={}
Y=K.Y
L['torso']=thin(*mc(K.torso),7000)
for n,a in(('slL',K.aL),('slR',K.aR)): L[n]=thin(*mc(np.maximum(a,-(K.torso+16)) if 0 else a),4600)
L['hood']=thin(*mc(K.hood),4000); L['collar']=thin(*mc(K.collar),1300)
z=np.load(S+'n9/low_00.npz'); nm=[str(a) for a in z['names']]
hl,hr=[__import__('te').katachi(a,L['sl'+a][0]) for a in 'LR']; L['hands']=(np.vstack([hl[0],hr[0]]),np.vstack([hl[1],hr[1]+len(hl[0])]))
for n,t in(('pack',3600),): L[n]=thin(I[n+'_v'],I[n+'_f'],t)
for b in 'RL': L['leg'+b]=__import__('ashi').katachi(b)
for b in 'RL': L['boot'+b]=__import__('kutsu').katachi(b)
hf=hm['f'][((1.72-hm['v'][hm['f'],1])/U<772).all(1)|(hm['v'][hm['f'],2]<.01).any(1)]; u_,i=np.unique(hf,return_inverse=True); L['himo']=thin(hm['v'][u_],i.reshape(-1,3),2600)
v,f=H['v'],H['f']; o,i=np.unique(np.round(v,6),axis=0,return_inverse=True); f_=i.ravel()[f]; f_=f_[(f_[:,0]!=f_[:,1])&(f_[:,1]!=f_[:,2])&(f_[:,2]!=f_[:,0])]
# 顔は目もとと口を細かく残す：顔と、後ろ頭を分けずに多めに
L['head']=thin(o,f_,10000)
# 目玉（前半分）
ev,ef=[],[]
for c,g in zip(H['C'],H['g']):
    z=g/np.linalg.norm(g); x=np.cross([0,1,0],z); x/=np.linalg.norm(x); y=np.cross(z,x); th=np.linspace(0,1.45,7); ph=np.arange(14)/14*2*np.pi; p=(np.sin(th)[:,None,None]*(np.cos(ph)[None,:,None]*x+np.sin(ph)[None,:,None]*y)+np.cos(th)[:,None,None]*z).reshape(-1,3)*float(H['r'])+c; q=np.arange(6*14).reshape(6,14); j=np.roll(q,-1,1); ff=np.concatenate([np.stack([q,q+14,j+14],-1).reshape(-1,3),np.stack([q,j+14,j],-1).reshape(-1,3)]); ef.append(ff+len(ev)*98); ev.append(p)
L['eye']=(np.vstack(ev),np.vstack(ef))
# 髪：流れにそった帯（毛の絵は抜きの画像）を重ねる。帯は横に少し丸める
import scipy.sparse as sp; ng=np.load('nagare.npz'); rg=np.random.default_rng(5); V=[];F=[];LU=[];CN=[];Ax=[]; SHD=[]; RK=[]; n0=0; NS=12; SW=3072/NS; C3=np.array([-1.,0,1.])
def card(c,nn,w0,strip,roll,lift,flip,ux=(0,1)):
    global n0
    m=len(c); tg=np.gradient(c,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True)+1e-9; x=np.cross(tg,nn); x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9; nz=np.cross(x,tg); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; t/=t[-1]; r=roll*np.clip(t*3,0,1); x2=x*np.cos(r)[:,None]+nz*np.sin(r)[:,None]; n2=np.cross(x2,tg); w=w0*(.62+.38*np.clip(t*4,0,1))*(1-.62*t**2.8)
    P=np.stack([c+x2*(w*a)[:,None]+n2*(lift-abs(a)*w*.28)[:,None] for a in C3],1); V.append(P.reshape(-1,3)); q=np.arange(m*3).reshape(m,3); a,b=q[:-1,:-1],q[:-1,1:]; F.append(np.concatenate([np.stack([a,b,b+3],-1).reshape(-1,3),np.stack([a,b+3,a+3],-1).reshape(-1,3)])+n0); u=np.array([ux[0],(ux[0]+ux[1])/2,ux[1]]); u=u[::-1] if flip else u; LU.append(np.stack([np.tile((strip+.03+u*.94)*SW,m),3080+np.repeat(t,3)*736],1)); CN.append((nn[:,None]*.80+x2[:,None]*C3[None,:,None]*(.12+.40*np.clip((t-.25)/.3,0,1))[:,None,None]).reshape(-1,3)); Ax.append(np.repeat(c,3,0)); n0+=m*3
_card=card
hw=dict(YK=.0135,NK=.0115,BK=.0152,FR=.0118,FL=.0112)
lo_={k:np.quantile(ng['lay'][ng['grp']==k],.36) for k in np.unique(ng['grp'])}
for a,k in enumerate(ng['grp']): SHD.append(np.repeat(ng['SH'][a],3)); RK.append(np.full(3*len(ng['G'][a]),ng['RK'][a])); card(ng['G'][a],ng['N'][a],hw[str(k)]*rg.uniform(.8,1.25),int(rg.integers(0,4) if ng['lay'][a]<lo_[str(k)] else rg.integers(3,NS-2)),rg.normal(0,.28 if str(k) not in('FL','FR') else .10),rg.uniform(-.001,.004) if str(k) not in('FL','FR') else 0.,rg.random()<.5)
def ito(c,nn,w0): # 風にほつれる細い毛（二枚の点で細い線）
    global n0
    m=len(c); tg=np.gradient(c,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True)+1e-9; x=np.cross(tg,nn); x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9; w=w0*(1-np.linspace(0,1,m)**2*.85); P=np.stack([c-x*w[:,None],c+x*w[:,None]],1); V.append(P.reshape(-1,3)); q=np.arange(m)*2; q=q[:-1]; F.append(np.concatenate([np.stack([q,q+1,q+3],-1),np.stack([q,q+3,q+2],-1)])+n0); LU.append(np.tile([[3054.,3092.]],(m*2,1))); CN.append(np.repeat(nn,2,0)); Ax.append(np.repeat(c,2,0)); SHD.append(np.full(m*2,.98)); RK.append(np.full(m*2,.5)); n0+=m*2
for a in rg.choice(len(ng['G']),14,False):
    c=ng['G'][a].copy(); t=np.linspace(0,1,len(c))[:,None]; o_=ng['N'][a]; fg=.35 if str(ng['grp'][a]) in('FR','FL') else 1.; t=np.clip((t-.30)/.70,0,1); c=c+o_*(.049*fg*t**1.4-.006)*rg.uniform(.5,1.2)+rg.normal(0,.026*fg,3)*t**2+np.array([-.03,.02,-.01])*t**3*rg.random()*(str(ng['grp'][a])=='BK'); q5=np.linspace(len(c)*.30,len(c)-1,34); c=np.stack([__import__('scipy.interpolate',fromlist=['x']).PchipInterpolator(np.arange(len(c)),c[:,d])(q5) for d in range(3)],1); o_=np.stack([np.interp(q5,np.arange(len(o_)),o_[:,d]) for d in range(3)],1); ito(c,o_,rg.uniform(.0013,.0019))
# 房：平たいレンズの形の筒。絵は抜きのない12番目の帯を使う
NX=5; xs=np.linspace(-1,1,NX); fr_=np.random.default_rng(8)
for c,nn,hw_,g_ in zip(ng['FC'],ng['FN'],ng['FW'],ng['FG']):
    m=len(c); tg=np.gradient(c,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); x=np.cross(tg,nn); x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9; nz=np.cross(x,tg); P=[];Q=[];US=[];sh=[]
    for sd in(1,-1):
        for a in(xs if sd>0 else xs[1:-1][::-1]): h=np.sqrt(max(1-a*a,0)); P.append(c+x*(hw_*a)[:,None]+nz*(sd*hw_*h*(.42 if sd>0 else .18))[:,None]); q=nn*.42+x*a*.80+nz*sd*h*.55; Q.append(q); US.append((a+1)/2); sh.append((1.06-.24*abs(a)**2.2) if sd>0 else .84)
    K=len(P); V.append(np.stack(P,1).reshape(-1,3)); CN.append(np.stack(Q,1).reshape(-1,3)); q=np.arange(m*K).reshape(m,K); j=np.roll(q,-1,1); F.append(np.concatenate([np.stack([q[:-1],j[:-1],j[1:]],-1).reshape(-1,3),np.stack([q[:-1],j[1:],q[1:]],-1).reshape(-1,3)])+n0); t=np.linspace(0,1,m); LU.append(np.stack([np.tile((11+.04+np.array(US)*.92)*SW,m),3080+np.repeat(t,K)*736],1)); Ax.append(np.repeat(c,K,0)); SHD.append((np.array(sh)[None]*(1-.10*np.clip((t-.2)/.5,0,1)*fr_.random())[:,None]).ravel()); RK.append(np.full(m*K,.9)); n0+=m*K
print('房の点',sum(len(a) for a in V[-len(ng['FC']):]))
L['loose']=(np.vstack(V),np.vstack(F)); LU=np.vstack(LU); CN=np.vstack(CN); CN/=np.linalg.norm(CN,axis=1,keepdims=True); AX=np.vstack(Ax); print('帯',len(V),'点',len(L['loose'][0]),'面',len(L['loose'][1]))
# 骨の割り当て：前の体の、同じ部品の近い点から
z=np.load(S+'n9/low_00.npz'); nm=[str(a) for a in z['names']]; D=np.zeros((len(z['P']),19)); np.add.at(D,(np.arange(len(D))[:,None],z['K']),z['W']); fr=dict(torso=['core'],hood=['core'],collar=['core'],slL=['armL'],slR=['armR'],pack=['pack'],legR=['legR'],legL=['legL'],bootR=['legR'],bootL=['legL'],hands=['armR','armL'],himo=['core'],loose=['hair']); o={}; names=list(L); acc=[]
for i,n in enumerate(names):
    v,f=L[n]; W=np.zeros((len(v),19)); wd=np.zeros(len(v))
    if n in('head','eye'): W[:,2]=1
    else:
        s=np.isin(z['part'],[nm.index(a) for a in fr[n]]); q=v
        if n=='hands':
            for side in(1,-1): # 左右を取りちがえない
                m_=(v[:,0]>(0.02 if n=='hands' else .012))==(side>0); b=nm.index(('arm' if n=='hands' else 'leg')+('L' if side>0 else 'R')); s2=z['part']==b; dd,jj=cKDTree(z['P'][s2]).query(v[m_],k=8); w=1/(dd+.004)**2; w/=w.sum(1,keepdims=True); W[m_]=(D[s2][jj]*w[...,None]).sum(1)
        elif n=='loose': kh=np.load(S+'n9/kami_hone.npz'); dd,jj=cKDTree(kh['P']).query(AX,k=4); w=1/(dd+.002)**2; w/=w.sum(1,keepdims=True); W=(kh['W'][jj]*w[...,None]).sum(1); wd=(kh['wind'][jj]*w).sum(1)
        else: dd,jj=cKDTree(z['P'][s]).query(v,k=8); w=1/(dd+.004)**2; w/=w.sum(1,keepdims=True); W=(D[s][jj]*w[...,None]).sum(1); wd=(z['wind'][s][jj]*w).sum(1)
    if n in('hood','collar'): W[:]=0; W[:,1]=1; 
    A=sp.csr_matrix((np.ones(3*len(f)),(np.r_[f[:,0],f[:,1],f[:,2]],np.r_[f[:,1],f[:,2],f[:,0]])),(len(v),len(v))); A=((A+A.T)>0).astype(float); A=sp.diags(1/np.asarray(A.sum(1)).ravel().clip(1))@A
    for _ in range(6): W=.5*W+.5*(A@W); wd=.5*wd+.5*(A@wd)
    W/=W.sum(1,keepdims=True)+1e-9; o[n+'_v'],o[n+'_f'],o[n+'_n'],o[n+'_W'],o[n+'_w']=v,f,vnorm(v,f),W,wd
    if n=='loose': o[n+'_n']=CN
    if n in('head','eye'): # 目のまわりは面のでこぼこを消して、絵のとおりに見せる
        fw_=sum(g/np.linalg.norm(g) for g in H['g']); fw_/=np.linalg.norm(fw_); d_=np.min([np.linalg.norm((v-(c+g/np.linalg.norm(g)*float(H['r'])))*[.75,1.2,1],axis=1) for c,g in zip(H['C'],H['g'])],0); k_=np.clip((.030-d_)/.012,0,1)[:,None]*(1 if n=='eye' else .85); N_=o[n+'_n']*(1-k_)+fw_*k_; o[n+'_n']=N_/np.linalg.norm(N_,axis=1,keepdims=True)
    if 1:  print(n,len(v),len(f),{a:round(b,2) for a,b in enumerate(W.mean(0)) if b>.02},'%.1fs'%(time.time()-t0))
np.savez('buhin.npz',shd=np.concatenate(SHD),rk=np.concatenate(RK),names=names,LU=LU,bind=z['bind'],**o)
