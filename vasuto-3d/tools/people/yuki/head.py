# 5 肌と顔。設定画の「05 HEAD CLOSE-UP」を、立体の目・鼻・口・あごへ合わせて写す
from scipy.interpolate import RBFInterpolator
ff_=np.load(S+'y4/ff2.npz'); R2=ff_['R']
def fr2(p): q=(p-np.array([.034,.905,.09]))@R2.T; return (q[:,0]-ff_['x0'])*9000+500,480-(q[:,1]+.018)*9000,q[:,2]
gx_,gy_,gz_=fr2(Oq); ox_,oy_,oz_=fr2(O); Fs=F[(lab[F]==1).all(1)]; _,_,zs=raster(np.stack([ox_,oy_],1),oz_,Fs,1000,1000); i_=np.clip(np.stack([gx_,gy_],1).astype(int),0,999); fvis=gz_>zs[i_[:,1],i_[:,0]]-.0025
import fh; near=(Oq[:,1]>.80); tp=fh.px(Qq); _,_,zh=raster(fh.px(Q),Q[:,2],F,1000,900); ih=np.clip(tp.astype(int),0,[999,899]); hvis=(Qq[:,2]>zh[ih[:,1],ih[:,0]]-.0035); nq=Nh; IL=refs['front']; c2=at(IL,tp[:,0]+560,tp[:,1]+132); am=cv2.morphologyEx((cv2.GaussianBlur((IL.max(2)>95).astype(np.float32),(0,0),3)>.45).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((61,61))); al2=at(cv2.GaussianBlur(cv2.erode(am,np.ones((13,13))).astype(np.float32),(0,0),4),tp[:,0]+560,tp[:,1]+132)
pm=np.zeros((900,1000),np.uint8); cv2.fillPoly(pm,[np.array(fh.SKINP,np.int32)],1); pm=cv2.GaussianBlur(cv2.erode(pm,np.ones((13,13))).astype(np.float32),(0,0),5); inF=at(pm,tp[:,0],tp[:,1])*near; fvis=hvis
_,_,FM2=faceframe(Oq[:1])[1:4] if False else (0,0,FM); n0f=np.stack([Nh[:,0],Nh[:,1],ss(-.05,.55,Nh[:,2])],1); ws=ss(.35,.65,LW[:,SKIN]); isS=LW[:,SKIN]>.5
wv=inF*fvis*ss(.10,.40,n0f[:,2])*(LW[:,SKIN]>.3)
def soften(v,sg):
    im=np.zeros((RES,RES),np.float32); im[m]=v; return (cv2.GaussianBlur(im,(0,0),sg)/(cv2.GaussianBlur(m.astype(np.float32),(0,0),sg)+1e-5))[m]
wv=np.minimum(wv,soften(wv,2.)); g=isS&(wv>.9)&(c2[:,2]>135)&(c2[:,2]>c2[:,0]*1.35)
# 写らない頬・耳・首は、近くの肌の色をなめらかに延ばす
idx_=np.where(g)[0]; idx_=idx_[::max(1,len(idx_)//5000)]; tone=np.median(c2[g],0); print('肌',tone,g.sum()); si=np.where(LW[:,SKIN]>.2)[0]; ext_=np.zeros((len(si),3)); T_c=cKDTree(Oq[idx_]); dd,ii=T_c.query(Oq[si],k=60,workers=4); w_=np.exp(-(dd-dd[:,:1])/.006); ext_=(c2[idx_][ii]*w_[...,None]).sum(1)/w_.sum(1)[:,None]; far=ss(.0,.012,dd[:,0])[:,None]; ext_=ext_*(1-far)+tone*far
sh_=.74+.26*np.clip(A[si]*1.15,0,1); ext_*=(sh_[:,None]**np.array([1.35,1.15,.8])); bl=ss(.30,.6,n0f[si][:,2]*0+soften(isS*1.,1.)[si]); sk=np.zeros_like(col); sk[si]=ext_
ear=np.exp(-((Oq-Oq[isS&(fx>830)&(fy>520)&(fy<640)].mean(0))**2).sum(1)/.012**2)[:,None] if (isS&(fx>830)&(fy>520)&(fy<640)).any() else 0; sk=sk*(1-ear*np.array([.16,.13,.0])); neckd=ss(.868,.852,Oq[:,1])[:,None]; sk=sk*(1-neckd*np.array([.30,.26,.18]))
sk=sk*(1-wv[:,None])+c2*wv[:,None]; col=col*(1-ws[:,None])+sk*ws[:,None]
# 6 髪。立体の毛の流れをたどって、束の筋を描く
E_=np.unique(np.sort(np.vstack([F[:,:2],F[:,1:],F[:,[2,0]]]),1),axis=0); E_=E_[(lab[E_]==HAIR).all(1)]; hv=np.unique(E_); hm=np.full(len(Q),-1); hm[hv]=np.arange(len(hv)); a_,b_=hm[E_].T; nh=len(hv); Pv,Nv=Q[hv],N[hv]; Nv=Nv/(np.linalg.norm(Nv,axis=1,keepdims=True)+1e-9)
from scipy.sparse import coo_matrix,diags
G_=coo_matrix((np.ones(2*len(a_)),(np.r_[a_,b_],np.r_[b_,a_])),shape=(nh,nh)).tocsr(); Lp=diags(1/np.maximum(np.asarray(G_.sum(1)).ravel(),1))@G_
def sm(v,k):
    for _ in range(k): v=.5*v+.5*(Lp@v)
    return v
Ns_=sm(Nv,3); d_=Pv[b_]-Pv[a_]; l_=np.linalg.norm(d_,axis=1)+1e-9; d_/=l_[:,None]; kp=((Ns_[b_]-Ns_[a_])*d_).sum(1); T9=(d_[:,:,None]*d_[:,None,:]).reshape(-1,9)*(kp**2)[:,None]; T9=np.stack([np.bincount(a_,T9[:,i],nh)+np.bincount(b_,T9[:,i],nh) for i in range(9)],1); T9=sm(T9,25); T9/=T9[:,[0,4,8]].sum(1)[:,None]+1e-9
low=ss(.86,.72,Pv[:,1]); g_=np.stack([-.55*low*(Pv[:,0]<.02),-np.ones(nh),-.15*low],1); g_-=Nv*(g_*Nv).sum(1)[:,None]; g_/=np.linalg.norm(g_,axis=1,keepdims=True)+1e-9
MM=T9.reshape(-1,3,3)+4*Nv[:,:,None]*Nv[:,None,:]-.45*g_[:,:,None]*g_[:,None,:]; ev,vec=np.linalg.eigh(MM); fl_=vec[:,:,0]; fl_*=np.sign((fl_*g_).sum(1))[:,None]; fl_=sm(fl_,12); fl_-=Nv*(fl_*Nv).sum(1)[:,None]; fl_/=np.linalg.norm(fl_,axis=1,keepdims=True)+1e-9
hi_=np.where(LW[:,HAIR]>.25)[0]; tr=cKDTree(Pv); X0=Qq[hi_]
import os
if os.path.exists(S+'y4/lic.npy') and len(np.load(S+'y4/lic.npy',mmap_mode='r'))==len(hi_): fine,mid,big=np.load(S+'y4/lic.npy').T
else:
    np.savez(S+'y4/licin.npz',X0=X0,Pv=Pv,Nv=Nv,fl_=fl_); import subprocess; pr_=[subprocess.Popen([sys.executable,S+'y4/lic.py',str(i)]) for i in range(3)]; [q.wait() for q in pr_]; fine,mid,big=[np.load(S+f'y4/lic{i}.npy') for i in range(3)]; np.save(S+'y4/lic.npy',np.stack([fine,mid,big],1))
print('髪',len(hi_),time.time()-t0)
s_=np.clip(.42*fine+.38*mid+.20*big,0,1); s_=ss(.10,.78,s_); ah=np.clip(A[hi_],0,1); cv_=soften((LW[:,HAIR]>.5)*A,6)[hi_]; s_=s_*(.35+.65*ss(.15,.75,ah))
sh0,sh1,sh2=np.array([164,146,148.]),np.array([222,212,211.]),np.array([240,236,236.]); hcol=np.where(s_[:,None]<.55,sh0+(sh1-sh0)*(s_/.55)[:,None],sh1+(sh2-sh1)*((s_-.55)/.45)[:,None])
hx,hy_,hz=X0.T; pk=.78*ss(.93,.74,hy_)*ss(.03,-.13,hx)*(.45+.55*big); hcol=hcol*(1-pk[:,None])+hcol*np.array([.99,.80,.985])*pk[:,None]; cy=ss(-.03,-.10,hz)*ss(-.02,.08,hx)*.8*(.4+.6*mid); hcol=hcol*(1-cy[:,None])+hcol*np.array([1.06,1.0,.80])*cy[:,None]
wh=ss(.3,.7,LW[hi_,HAIR])[:,None]; col[hi_]=col[hi_]*(1-wh)+hcol*wh
# 7 頭の正面。イラストの生え際、髪、耳まで、そのまま写す
isH=LW[:,HAIR]>.5; wi=hvis*al2*np.where(isH,ss(-.02,.26,Nh[:,2]),np.where((tp[:,0]>630)&(tp[:,1]<385),ss(-.45,-.15,Nh[:,2]),ss(.03,.30,Nh[:,2])))*near*np.where(isH,ss(.79,.86,y),ss(.83,.845,y))*(LW[:,HAIR]+LW[:,SKIN]>.5); 
lm2=c2.mean(1); sd=isS*ss(.42,.2,Nh[:,2])*ss(600,618,tp[:,0])*ss(175,130,lm2); c2=c2*(1-.8*sd[:,None])+np.array([200,186,190.])*.8*sd[:,None]; pk_=at(cv2.dilate(pm,np.ones((25,25))),tp[:,0],tp[:,1])>.2; earz=np.hypot((tp[:,0]-673)/26,(tp[:,1]-258)/56)<1; wi=np.where(isH&~pk_&~earz&(c2[:,2]>c2[:,0]*1.45)&(c2[:,1]<c2[:,2]*.86)&(c2[:,2]>c2[:,0]+45),0,wi); wi=np.minimum(wi,soften(wi,2.5))
dk=isS*ss(596,640,tp[:,0])*ss(300,325,tp[:,1]); col=col*(1-dk[:,None]*np.array([.46,.44,.36])) # 耳の下からうなじは、髪の影に沈む
col=col*(1-wi[:,None])+c2*wi[:,None]
