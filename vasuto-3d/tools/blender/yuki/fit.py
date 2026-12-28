# 二枚の絵（正面・拡大図）の目印に同時に合う、左右対称の頭。土台は MakeHuman（CC0）
from ko import *; from scipy.spatial import cKDTree; from scipy.spatial.transform import Rotation as Ro
t=np.load(D+'tpl_female_asian.npz'); v,f,ve,fe,l,ok,eL,eR=[t[k] for k in('v','f','ve','fe','l','ok','eL','eR')]; c0=(eL+eR)/2; print('目の間',np.linalg.norm(eL-eR),'範囲',v.min(0),v.max(0))
l=l.copy(); lz=t['lz']; g=ok&(l[:,2]>c0[2]-.05); off=np.median(l[g,2]+lz[g]); l[~g,2]=off-lz[~g]; X0=l-c0
# 左右の組：鏡にうつして一番近い点
M=np.array([-1,1,1]); d,pr=cKDTree(X0*M).query(X0); print('鏡のずれ mm',np.median(d)*1000,d.max()*1000); X0=(X0+X0[pr]*M)/2
A=[np.load(f'lm_{n}.npy') for n in('front','close')]; Y=[]
for a in A: Y.append(np.stack([a[:,0],-a[:,1],-a[:,2]],1))
# 口の中・虹彩に近い点は同じ重み。髪で隠れた輪郭の上がわは軽く
w=np.ones(468); w[X0[:,1]>.045]=.25
def pose(X,Y,wz=.15):
    W=w/w.sum(); mx,my=(X*W[:,None]).sum(0),(Y*W[:,None]).sum(0); x,y=X-mx,Y-my
    U,Sg,Vt=np.linalg.svd((y*W[:,None]).T@x); R=U@np.diag([1,1,np.linalg.det(U@Vt)])@Vt; s=Sg.sum()/((x**2).sum(1)*W).sum()
    # xy だけの当てはめを、角度まわりの最小化で仕上げる
    from scipy.optimize import least_squares
    r0=np.r_[Ro.from_matrix(R).as_rotvec(),s*1e-4]
    def e(p):
        q=p[3]*1e4*(x@Ro.from_rotvec(p[:3]).as_matrix().T); d=(q-y); d-= (d*W[:,None]).sum(0); return (np.c_[d[:,:2],wz*d[:,2:]]*np.sqrt(w)[:,None]).ravel()
    p=least_squares(e,r0).x; R=Ro.from_rotvec(p[:3]).as_matrix(); s=p[3]*1e4; q=s*(x@R.T)-y; return s,R,my-s*R@mx-0+0*(q.mean(0))
X=X0.copy()
from scipy.spatial.distance import cdist
for it in range(12):
    P=[pose(X,y) for y in Y]
    # 変形 D：左右対称、なめらか（ガウスの重ね合わせ）で解く
    K=np.exp(-cdist(X0,X0)**2/(2*.018**2))+.35*np.exp(-cdist(X0,X0)**2/(2*.06**2)); lam=.02
    # 各点の目標（カメラの見る面の中だけ動かす。奥行きは絵の推定を弱く）
    H=np.zeros((468,3,3)); b=np.zeros((468,3))
    for (s,R,T),y,vw in zip(P,Y,(1.,1.)):
        J=s*R; ww=np.array([1,1,.02])*vw/s**2; r=y-T-X0@J.T; H+=np.einsum('ki,k,kj->ij',J,ww,J)[None]*w[:,None,None]; b+=np.einsum('ki,k,nk->ni',J,ww,r)*w[:,None]
    # 鏡で足し合わせる
    Mm=np.diag(M); H=H+np.einsum('ij,njk,kl->nil',Mm,H[pr],Mm); b=b+b[pr]*M; H+=np.eye(3)*1e-3
    Dt=np.linalg.solve(H,b[...,None])[...,0]; W_=w; C=np.linalg.solve(K+lam*np.eye(468)/W_[:,None],Dt); Dn=K@C; X=X0+(Dn+Dn[pr]*M)/2
for n,(s,R,T),y in zip(('front','close'),P,Y):
    e=(s*(X@R.T)+T-y)[:,:2]; print(n,'向き',Ro.from_matrix(R).as_euler('yxz',degrees=True).round(1),'倍率',s,'ずれ px',np.linalg.norm(e,axis=1).mean().round(2),'顔の高さ px',np.ptp(y[:,1]))
print('変形 mm',np.linalg.norm(X-X0,axis=1).mean()*1000,np.linalg.norm(X-X0,axis=1).max()*1000)
np.savez('fit.npz',X0=X0,X=X,c0=c0,pr=pr,**{f'{n}{i}':P[i][j] for i in(0,1) for j,n in enumerate('sRT')})
