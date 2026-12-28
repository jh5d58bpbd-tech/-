# ゲーム用の軽い体：形を部品ごとに作り、間引いて、骨を割り当て、色を焼く点を用意 → low.npz
import sys,json,numpy as np,time,cv2; from scipy.ndimage import gaussian_filter,binary_fill_holes; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes
import fast_simplification as fs; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; t0=time.time()
sys.argv=['x','st=3.6']; sys.path.insert(0,S+'f1'); sys.path.insert(0,S+'h5'); import katachi as K; from ko import vnorm
U=K.U
def mc(f): 
    f=gaussian_filter(np.broadcast_to(f,(len(K.x),len(K.y),len(K.z))).astype(np.float32),.7); f=np.pad(f,1,constant_values=9); v,t,_,_=marching_cubes(f,0); p=(v-1)*K.ST+[K.x[0],K.y[0],K.z[0]]; return fix(np.c_[(p[:,0]-1000)*U,1.72-p[:,1]*U,p[:,2]*U],t)
def fix(w,t): a,b,c=w[t[:,0]],w[t[:,1]],w[t[:,2]]; return w,(t if (a*np.cross(b,c)).sum()>0 else t[:,::-1])
def thin(v,f,n): v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=n,agg=3); return v.astype(float),f
I=np.load(S+'f1/iro.npz'); H=np.load(S+'h5/yuki_head.npz'); km=np.load(S+'h5/kami.npz'); hm=np.load(S+'f1/himo.npz'); L={}
Y=K.Y
L['torso']=thin(*mc(K.torso),7500)
for n,a in(('slL',K.aL),('slR',K.aR)): L[n]=thin(*mc(np.maximum(a,-(K.torso+16)) if 0 else a),4600)
L['hood']=thin(*mc(K.hood),4000); L['collar']=thin(*mc(K.collar),1300)
z=np.load(S+'n9/low_00.npz'); nm=[str(a) for a in z['names']]
for n,t in(('pack',3600),('hands',3600)): L[n]=thin(I[n+'_v'],I[n+'_f'],t)
s_=np.isin(z['part'],[nm.index('legR'),nm.index('legL')]); pp=z['part'][s_][cKDTree(z['P'][s_]).query(I['legs_v'])[1]]
for b in('legR','legL'): # 足は左右を別々に
    f=I['legs_f']; f=f[(pp[f]==nm.index(b)).sum(1)>1]; u_,i=np.unique(f,return_inverse=True); L[b]=thin(I['legs_v'][u_],i.reshape(-1,3),3900)
L['himo']=thin(hm['v'],hm['f'],3000)
v,f=H['v'],H['f']; o,i=np.unique(np.round(v,6),axis=0,return_inverse=True); f_=i.ravel()[f]; f_=f_[(f_[:,0]!=f_[:,1])&(f_[:,1]!=f_[:,2])&(f_[:,2]!=f_[:,0])]
# 顔は目もとと口を細かく残す：顔と、後ろ頭を分けずに多めに
L['head']=thin(o,f_,11000)
# 目玉（前半分）
ev,ef=[],[]
for c,g in zip(H['C'],H['g']):
    z=g/np.linalg.norm(g); x=np.cross([0,1,0],z); x/=np.linalg.norm(x); y=np.cross(z,x); th=np.linspace(0,1.45,7); ph=np.arange(14)/14*2*np.pi; p=(np.sin(th)[:,None,None]*(np.cos(ph)[None,:,None]*x+np.sin(ph)[None,:,None]*y)+np.cos(th)[:,None,None]*z).reshape(-1,3)*float(H['r'])+c; q=np.arange(6*14).reshape(6,14); j=np.roll(q,-1,1); ff=np.concatenate([np.stack([q,q+14,j+14],-1).reshape(-1,3),np.stack([q,j+14,j],-1).reshape(-1,3)]); ef.append(ff+len(ev)*98); ev.append(p)
L['eye']=(np.vstack(ev),np.vstack(ef))
# 髪：毛の束を固めて一つの形に
G=km['H'].astype(float); k_,J=G.shape[:2]; h_=.0032; pts=np.concatenate([G[:,a]*(1-t)+G[:,a+1]*t for a in range(J-1) for t in(0,.5)]); lo=pts.min(0)-.03; sh=np.ceil((pts.max(0)+.03-lo)/h_).astype(int); d=np.bincount(np.ravel_multi_index(((pts-lo)/h_).astype(int).T,sh),minlength=sh.prod()).reshape(sh).astype(np.float32); d=gaussian_filter(np.minimum(d,6),1.0)
from scipy.ndimage import grey_closing; j_=int((1.50-lo[1])/h_); up_=d[:,j_:].copy(); d[:,j_:]=np.maximum(up_,grey_closing(gaussian_filter(up_,1.2)*1.25,size=(9,9,9))) # 頭のまわりの毛の薄い所に穴をあけない
v,t,_,_=marching_cubes(d,.55); v=v*h_+lo+h_*.5; v,t=fix(v,t); print('髪の殻',len(t))
hv,hn=o,vnorm(o,f_); tr=cKDTree(hv); dd,ii=tr.query(v); ins=((v-hv[ii])*hn[ii]).sum(1); bad=(ins<.0015)&(dd<.05)&(v[:,1]>1.44); t=t[~bad[t].all(1)] # 頭にうもれた裏がわは捨てる
nf=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); nf/=np.linalg.norm(nf,axis=1,keepdims=True)+1e-9; mc_=v[t].mean(1); inw=((nf*hn[ii[t[:,0]]]).sum(1)<-.35)&(dd[t[:,0]]<.03)
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as CC
n_,lb=CC(sp.csr_matrix((np.ones(3*len(t)),(np.r_[t[:,0],t[:,1],t[:,2]],np.r_[t[:,1],t[:,2],t[:,0]])),(len(v),len(v)))); c_=np.bincount(lb[t[:,0]],minlength=n_); t=t[c_[lb[t[:,0]]]>500]; print('髪 残り',len(t)); u_,i=np.unique(t,return_inverse=True); 
def smooth(v,f,n):
    A=sp.csr_matrix((np.ones(3*len(f)),(np.r_[f[:,0],f[:,1],f[:,2]],np.r_[f[:,1],f[:,2],f[:,0]])),(len(v),len(v))); A=((A+A.T)>0).astype(float); A=sp.diags(1/np.asarray(A.sum(1)).ravel().clip(1))@A
    for _ in range(n): v=.4*v+.6*(A@v)
    return v
sv,sf=v[u_],i.reshape(-1,3); q=smooth(sv,sf,40); sn=vnorm(q,sf); sv=smooth(sv,sf,3); d3,i3=tr.query(sv); ou=~(((sn*hn[i3]).sum(1)<.15)&(d3<.06)&(sv[:,1]>1.43)); sv0=sv.copy(); hi=np.clip((sv[:,1]-1.48)/.07,0,1)[:,None]; sv=sv-sn*.0055*(1-hi); ce_=sv0[sf].mean(1); dc,ic=tr.query(ce_); fn_=sn[sf].mean(1); kill=((fn_*(ce_-hv[ic])/(dc[:,None]+1e-9)).sum(1)<.25)&(dc<.06)&(ce_[:,1]<1.53)&(ce_[:,1]>1.30)&(ce_[:,2]>-.03); hk=lambda p:(p[...,0]<-.02)&(p[...,1]>1.16)&(p[...,1]<1.43)&(p[...,2]>-.135)&(p[...,2]<.015); kill|=hk(ce_); sf=sf[~kill]; print('頬ぎわの裏',kill.sum()); q_,i=np.unique(sf,return_inverse=True); sv=sv[q_]; sf=i.reshape(-1,3); L['hair']=thin(sv,sf,9000); HN=(cKDTree(sv0[ou]),sn[ou],sv0[ou])
# 毛束：似た流れをまとめて一本ずつの帯にし、頭と体の外向きに寝かせて重ねる
from scipy.cluster.vq import kmeans2; fz=np.load(S+'h5/fusa.npz'); Gd=fz['G']; NL=220; X_=np.concatenate([Gd[:,[4,10]]*1.6,Gd[:,[18,26,35]]],1).reshape(len(Gd),-1); ce,lb=kmeans2(X_,NL,minit='++',seed=5,iter=30); V=[];F=[];Lk=[];LU=[];M=13; rg=np.random.default_rng(4); n0=0
def lock(c,w0,seed,lift):
    global n0
    c=c.copy(); nn=HN[1][HN[0].query(c)[1]]; 
    for _ in range(6): nn[1:-1]=(nn[:-2]+nn[1:-1]*2+nn[2:])/4
    tg=np.gradient(c,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True)+1e-9; x=np.cross(tg,nn); x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9; nn=np.cross(x,tg); t=np.linspace(0,1,len(c)); w=w0*np.clip(.55+t*2.2,0,1)*(1-t**3.2)**.8+.0003; th=np.minimum(w*.36,.0052); c=c+nn*lift
    i5=HN[0].query(c)[1]; dp=((HN[2][i5]-c)*nn).sum(1); up=np.where(dp<.045,dp,0).clip(0,.045); up=np.convolve(np.pad(up,2,mode='edge'),np.ones(5)/5,'valid')
    if seed<1000: hi=np.clip((c[:,1]-1.495)/.075,0,1); hi=hi*hi*(3-2*hi); c=c+nn*(up*(1-.5*t**4)*(1-hi)-hi*.004)[:,None]; lift=(lift*(1-hi)-.004*hi)[:,None]
    row,col=(seed%2,seed//2*16+1) if seed<1000 else ((seed-1000)%2,1768+(seed-1000)//2*7+1); wd_=13 if seed<1000 else 4; LU.append(np.stack([col+wd_*(s0:=np.tile([0,.27,.73,1.],len(c))),2056+row*372+np.repeat(t,4)*360],1))
    ring=np.stack([c-x*w[:,None]-nn*th[:,None]*.5,c-x*w[:,None]*.45+nn*th[:,None]*.8,c+x*w[:,None]*.45+nn*th[:,None]*.8,c+x*w[:,None]-nn*th[:,None]*.5],1); m=len(c); V.append(ring.reshape(-1,3)); q=np.arange(m*4).reshape(m,4); a,b=q[:-1],np.roll(q[:-1],-1,1); f=np.concatenate([np.stack([a,b,b+4],-1).reshape(-1,3),np.stack([a,b+4,a+4],-1).reshape(-1,3)]); F.append(f+n0); s_=np.tile([-1,-.45,.45,1.],m); Lk.append(np.c_[np.full(m*4,seed),s_*np.repeat(w,4),np.repeat(t,4)]); n0+=m*4
idx=np.linspace(0,35,M).astype(int)
for a in range(NL):
    g=np.where(lb==a)[0]
    if len(g)==0: continue
    j=g[np.abs(X_[g]-ce[a]).sum(1).argmin()]; sd=np.linalg.norm(Gd[g][:,14:26]-Gd[g][:,14:26].mean(0),axis=2).mean() if len(g)>1 else .003; lock(Gd[j][idx],float(np.clip(.0085+1.2*sd,.009,.018)),a,rg.uniform(-.0012,.0038))
w=(lambda l:(l>.3)*1.)(np.linalg.norm(np.diff(G,axis=1),axis=2).sum(1)); 
for a,i in enumerate(rg.choice(k_,70,False,w/w.sum())): c=G[i][np.linspace(J*.3,J-1,9).astype(int)]; lock(c+(c-c[:1])*np.linspace(0,.05,9)[:,None],.0016,1000+a,.003)
v_,f_2=np.vstack(V),np.vstack(F); L['loose']=(v_,f_2); LK=np.vstack(Lk); LU=np.vstack(LU); f_2=f_2[~hk(v_[f_2].mean(1))]; L['loose']=(v_,f_2)
vv=v_[f_2]; print('毛束の向き',np.mean((np.cross(vv[:,1]-vv[:,0],vv[:,2]-vv[:,0])*HN[1][HN[0].query(vv.mean(1))[1]]).sum(1)>0).round(2),len(f_2))
# 骨の割り当て：前の体の、同じ部品の近い点から
z=np.load(S+'n9/low_00.npz'); nm=[str(a) for a in z['names']]; D=np.zeros((len(z['P']),19)); np.add.at(D,(np.arange(len(D))[:,None],z['K']),z['W']); fr=dict(torso=['core'],hood=['core'],collar=['core'],slL=['armL'],slR=['armR'],pack=['pack'],legR=['legR'],legL=['legL'],hands=['armR','armL'],himo=['core'],hair=['hair'],loose=['hair']); o={}; names=list(L); acc=[]
for i,n in enumerate(names):
    v,f=L[n]; W=np.zeros((len(v),19)); wd=np.zeros(len(v))
    if n in('head','eye'): W[:,2]=1
    else:
        s=np.isin(z['part'],[nm.index(a) for a in fr[n]]); q=v
        if n=='hands':
            for side in(1,-1): # 左右を取りちがえない
                m_=(v[:,0]>(0.02 if n=='hands' else .012))==(side>0); b=nm.index(('arm' if n=='hands' else 'leg')+('L' if side>0 else 'R')); s2=z['part']==b; dd,jj=cKDTree(z['P'][s2]).query(v[m_],k=8); w=1/(dd+.004)**2; w/=w.sum(1,keepdims=True); W[m_]=(D[s2][jj]*w[...,None]).sum(1)
        else: dd,jj=cKDTree(z['P'][s]).query(v,k=8); w=1/(dd+.004)**2; w/=w.sum(1,keepdims=True); W=(D[s][jj]*w[...,None]).sum(1); wd=(z['wind'][s][jj]*w).sum(1)
    if n in('hood','collar'): W[:]=0; W[:,1]=1; 
    A=sp.csr_matrix((np.ones(3*len(f)),(np.r_[f[:,0],f[:,1],f[:,2]],np.r_[f[:,1],f[:,2],f[:,0]])),(len(v),len(v))); A=((A+A.T)>0).astype(float); A=sp.diags(1/np.asarray(A.sum(1)).ravel().clip(1))@A
    for _ in range(6): W=.5*W+.5*(A@W); wd=.5*wd+.5*(A@wd)
    W/=W.sum(1,keepdims=True)+1e-9; o[n+'_v'],o[n+'_f'],o[n+'_n'],o[n+'_W'],o[n+'_w']=v,f,vnorm(v,f),W,wd
    if n in('hair','loose'): # 光の当たり方は、ならした面で（でこぼこを拾わない）
        q=v.copy()
        nn=HN[1][HN[0].query(v,k=6)[1]].mean(1)*(.9 if n=='hair' else .72)+o[n+'_n']*(.1 if n=='hair' else .28); o[n+'_n']=nn/np.linalg.norm(nn,axis=1,keepdims=True)
    if 1:  print(n,len(v),len(f),{a:round(b,2) for a,b in enumerate(W.mean(0)) if b>.02},'%.1fs'%(time.time()-t0))
np.savez(S+'g3/buhin.npz',names=names,LK=LK,LU=LU,bind=z['bind'],**o)
