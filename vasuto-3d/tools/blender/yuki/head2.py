# 目の輪郭・横顔・頭の大きさを合わせて、ユキの頭を仕上げる（左右対称の座標）
from ko import *; from head import *; from scipy.interpolate import interp1d; from scipy.optimize import least_squares
SR=[q[f'R{i}'] for i in(0,1)]; Ss=[float(q[f's{i}']) for i in(0,1)]; TT=[q[f'T{i}'] for i in(0,1)]
V=warp(v)
# --- 横顔 ---
def mid(V):
    m=np.abs(V[:,0])<.004; return m
pr_=np.array([(1124,165),(1116,207),(1139,244),(1123,261),(1126,272),(1117,282),(1118,292),(1109,305),(1106,322),(1096,339)],float)
def line(V): # まんなかの一番前の線を、高さごとに
    m=np.abs(V[:,0])<.006; ys=np.arange(-.105,.06,.001); z=[]
    for y in ys: s=m&(np.abs(V[:,1]-y)<.0022); z.append(V[s,2].max() if s.any() else np.nan)
    return ys,np.array(z)
ys,zs=line(V); ok=~np.isnan(zs); ys,zs=ys[ok],zs[ok]
# 立体の目印（高さ）：鼻のつけ根、鼻先、鼻の下、上くちびる、口、下くちびる、くぼみ、あご
L=X; I=[9,168,4,164,0,13,17,18,199,152]; P3=L[I]; P3=np.stack([P3[:,2],P3[:,1]],1); T2=np.stack([pr_[:,0],-pr_[:,1]],1)
def sim(p,x): c,s=np.cos(p[0])*p[1],np.sin(p[0])*p[1]; return np.stack([c*x[:,0]-s*x[:,1]+p[2],s*x[:,0]+c*x[:,1]+p[3]],1)
from numpy.linalg import lstsq
A=np.r_[np.c_[T2[:,0],-T2[:,1],np.ones(10),np.zeros(10)],np.c_[T2[:,1],T2[:,0],np.zeros(10),np.ones(10)]]; a,b,cx,cy=lstsq(A,np.r_[P3[:,0],P3[:,1]],rcond=None)[0]; print('横の倍率',1/np.hypot(a,b),'傾き',np.degrees(np.arctan2(b,a))); G=np.stack([a*T2[:,0]-b*T2[:,1]+cx,b*T2[:,0]+a*T2[:,1]+cy],1); d=G-P3; print('横顔の差 mm',(d*1000).round(1).tolist())
d[0]=(.0012,0); d[1]=(-.0008,-.002); d*=.75; an=np.array([[P3[0,0]-.004,.075],[P3[-1,0]-.05,-.13]]); 
def prof(P):
    yy=P3[:,1]; w=np.exp(-(P[:,None,1]-yy)**2/(2*.0075**2)); K=np.exp(-(yy[:,None]-yy)**2/(2*.0075**2))+np.eye(10)*.05; C=np.linalg.solve(K,d); D=w@C; lat=np.exp(-P[:,0]**2/(2*.0125**2))*np.clip((P[:,2]-(P3[-1,0]-.045))/.03,0,1); P=P.copy(); P[:,2]+=D[:,0]*lat; P[:,1]+=D[:,1]*lat; return P
V=prof(V); Xp=prof(X)
# --- 目 ---
from scipy.spatial import cKDTree
cont={'L':dict(front=dict(up=[(1031,214),(1036,204),(1042,196),(1049,190),(1057,186.5),(1066,184.5),(1074,184),(1083,185)],lo=[(1031,214),(1040,217),(1050,215),(1060,211.5),(1069,207),(1075,201.5),(1080,194),(1083,185)],ir=(1058,196)),
               close=dict(up=[(444,358),(450,344),(460,334),(470,328),(482,324),(495,321),(507,317),(518,312)],lo=[(444,358),(453,362),(465,361),(478,358),(490,354),(500,348),(509,338),(518,312)],ir=(489,336))),
      'R':dict(front=dict(up=[(970,236),(963,230),(955,226),(946,223.5),(937,222.5),(928,223),(920,226),(912,231)],lo=[(970,236),(962,240),(953,243),(944,245),(935,245),(926,243),(918,239),(912,231)],ir=(950,231)),
               close=dict(up=[(364,391),(356,385),(346,382),(336,380),(326,380),(316,382),(306,386),(297,392)],lo=[(364,391),(356,397),(346,402),(336,405),(326,406),(316,404),(306,399),(297,392)],ir=(340,391)))}
def back(i,p,z): # 絵の点 → 頭の座標（奥行き z を仮定して、面 z(x,y) の上へ）
    p=np.array(p,float); o=np.zeros((len(p),3)); o[:,2]=z
    for _ in range(20):
        # s R x + T = (px,-py,*)
        c=(np.c_[p[:,0],-p[:,1]]-TT[i][:2])/Ss[i]; R=SR[i]; o[:,:2]=np.linalg.solve(R[:2,:2],(c-o[:,2:]*R[:2,2]).T).T
        dd,ii=cKDTree(Xp[:,:2]).query(o[:,:2],k=6); w=1/(dd+1e-4); o[:,2]=(Xp[ii,2]*w).sum(1)/w.sum(1)
    return o
M=np.array([-1,1,1]); ev=lambda p,n=24: (lambda s: np.stack([np.interp(np.linspace(0,1,n),s/s[-1],p[:,c]) for c in range(3)],1))(np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,:2],axis=0),axis=1))])
cu={}
for h in('up','lo'):
    c=[(ev(back(i,cont[e][n][h],0))*(1 if e=='L' else M),w) for i,n in enumerate(('front','close')) for e,w in(('L',(1.,.6)[i]),('R',(.7,.35)[i]))]; print(h,'ばらつき mm',(np.std([a for a,_ in c],0).mean(0)*1000).round(2)); cu[h]=sum(a*w for a,w in c)/sum(w for _,w in c)
e=(cu['up'][0]+cu['lo'][0])/2; cu['up'][0]=cu['lo'][0]=e; e=(cu['up'][-1]+cu['lo'][-1])/2; cu['up'][-1]=cu['lo'][-1]=e
wv=np.sin(np.linspace(0,1,24)*np.pi)**.6; cu['up']=cu['up']+(cu['lo']-cu['up'])*(.12*wv)[:,None]; cu['lo']=cu['lo']+(cu['up']-cu['lo'])*(.05*wv)[:,None]
print('目の幅 mm',np.linalg.norm(cu['up'][0]-cu['up'][-1])*1000,'高さ',(cu['up'][12]-cu['lo'][12])*1000)
r=.0185; Pc=np.vstack([cu['up'],cu['lo'][1:-1]]); C=least_squares(lambda c: np.r_[np.linalg.norm(Pc-c,axis=1)-r,(c[:2]-Pc[:,:2].mean(0))*.6],np.r_[Pc.mean(0)[:2],Pc[:,2].mean()-r]).x; print('眼球の中心',C)
onb=lambda p,rr: np.c_[p[:,:2],C[2]+np.sqrt(np.clip(rr**2-((p[:,:2]-C[:2])**2).sum(1),(.45*rr)**2,None))]
tg={h:onb(cu[h],r+.0007) for h in cu}
# 元の形のまぶたのふち：正面から見える白目のふち
P0=np.vstack([v,ve]); F0=np.vstack([f,fe+len(v)]); sc=9000; W=H=1400; o2=np.stack([W/2+(P0[:,0]-.0276)*sc,H/2-P0[:,1]*sc],1); fb,bc,zb=raster(o2,P0[:,2],F0,W,H); m=(fb>=len(f)).astype(np.uint8); n_,lb,st,_=cv2.connectedComponentsWithStats(m); m=(lb==1+st[1:,4].argmax()).astype(np.uint8); cc_=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0]; print('ふち',len(cc_),st[1:,4])
i0,i1=cc_[:,0].argmin(),cc_[:,0].argmax(); a_,b_=sorted((i0,i1)); s1=cc_[a_:b_+1]; s2=np.r_[cc_[b_:],cc_[:a_+1]]
def lift(s):
    s=s if s[0,0]<s[-1,0] else s[::-1]; zf=cv2.dilate(np.where(fb<len(f),zb,-9).astype(np.float32),np.ones((5,5))); p=np.c_[(s[:,0]-W/2)/sc+.0276,-(s[:,1]-H/2)/sc,zf[s[:,1],s[:,0]]]; return ev(p)
s1,s2=lift(s1),lift(s2); up0,lo0=(s1,s2) if s1[:,1].mean()>s2[:,1].mean() else (s2,s1); print('元の目の幅',np.linalg.norm(up0[0]-up0[-1])*1000)
u1,l1=prof(warp(up0)),prof(warp(lo0))
A0=np.vstack([u1,l1[1:-1]]); B0=np.vstack([tg['up'],tg['lo'][1:-1]]); A0,B0=np.vstack([A0,A0*M]),np.vstack([B0,B0*M])
# 動かさない点：まゆ、鼻、ほほ、こめかみ
far=Xp[(cKDTree(B0).query(Xp)[0]>.0125)]; A1=np.vstack([A0,far]); D1=np.vstack([B0-A0,far*0])
def eyefix(P):
    k=lambda a,b: np.exp(-cdist(a,b)/.0085)*(1+cdist(a,b)/.0085); K=k(A1,A1)+np.eye(len(A1))*3e-3; return P+k(P,A1)@np.linalg.solve(K,D1)
V=eyefix(V); att=t['att']
# 絵柄に合わせて、ひたい・まゆ・ほほの骨ばった所をなめらかに（目・鼻・口・耳は残す）
import scipy.sparse as sp
ed=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0); n_v=len(V); Ad=sp.csr_matrix((np.ones(2*len(ed)),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),(n_v,n_v)); Ad=sp.diags(1/np.asarray(Ad.sum(1)).ravel().clip(1))@Ad
ss=lambda x,a,b: (lambda t_: t_*t_*(3-2*t_))(np.clip((x-a)/(b-a),0,1))
B2=np.vstack([B0,Xp[[1,2,98,327,4,5,195,6,61,291,0,17,13,14,37,267,84,314]]]); keepw=ss(cKDTree(B2).query(V)[0],.004,.013)*(1-ss(att[:,2],.0,.3))*(V[:,1]>-.12)
for _ in range(70): V=V+(Ad@V-V)*(.7*keepw)[:,None]

# --- 頭の大きさ：髪の厚み分、上と後ろを少し小さく。耳は後ろ・外へ
k=np.clip((V[:,1]-.045)/.09,0,1)**1.5; V[:,1]+=k*.013; 
ear=att[:,2]; ec=(V*ear[:,None]).sum(0)/ear.sum(); V[:,2]-=ear*.006; V[:,1]+=ear*((V[:,1]-ec[1])*-.12-.0085); V[:,0]+=np.sign(V[:,0])*ear*.0065
V0=V.copy()
nc=Xp[4]+[0,-.001,-.004]; wn=np.exp(-(((V-nc)/[.02,.0125,.02])**2).sum(1)); V[:,0]*=1-.34*wn; V[:,1]+=.0012*wn
mc=Xp[[13,14]].mean(0); wm=np.exp(-(((V-mc)/[.026,.013,.03])**2).sum(1)); V[:,0]*=1-.135*wm; cs=Xp[[61,78,191,80,81,82,13,312,311,310,415,308,291]]; cs2=Xp[[61,78,95,88,178,87,14,317,402,318,324,308,291]]; j=cs[:,0].argsort(); sy=np.interp(V[:,0],cs[j,0],((cs+cs2)/2)[j,1]); dy=V[:,1]-sy; in_=(np.abs(V[:,0])<cs[:,0].max()+.001)&(np.abs(dy)<.012)&(V[:,2]>mc[2]-.02); g=np.exp(-(dy/.0035)**2)*in_; V[:,1]-=np.sign(dy)*np.minimum(np.abs(dy),.0011)*g; lw=np.exp(-((V[:,0]/.026)**2+(dy/.010)**2))*np.clip((V[:,2]-mc[2]+.03)/.02,0,1); V[:,1]-=dy*.16*lw; V[:,2]-=.0008*lw; co_=Xp[[61,291]]; V[:,1]+=.0028*np.exp(-(((V[:,None,:2]-co_[None,:,:2])/[.0085,.0095])**2).sum(2)).max(1)*np.clip((V[:,2]-mc[2]+.04)/.02,0,1)
nk=np.clip((-V[:,1]-.058)/.045,0,1); nk=nk*nk*(3-2*nk)*np.clip((-V[:,2]-.005)/.03,0,1); V[:,0]*=1-.2*nk; V[:,2]=V[:,2]+(-.045-V[:,2])*.30*nk
# 設定画との測りくらべで直す分（hakaru.py）：鼻先を上へ、口を少し上へ、あご周りを丸く
wt=np.exp(-(((V-Xp[4])/[.016,.013,.026])**2).sum(1)); V[:,1]+=.0034*wt; V[:,2]+=.0006*wt
V[:,1]+=.0012*np.exp(-(((V-mc)/[.03,.011,.03])**2).sum(1)); fz=np.clip((V[:,2]+.075)/.05,0,1); fz=fz*fz*(3-2*fz)
jw=np.exp(-((V[:,1]+.060)/.026)**2)*np.clip((np.abs(V[:,0])-.010)/.028,0,1)*fz; V[:,0]*=1+.075*jw; V[:,1]-=.0035*jw
V[:,1]-=.0014*np.exp(-(((V-Xp[152])/[.03,.014,.03])**2).sum(1)); nc=nc+[0,.0034,0]
ns=np.exp(-(((V-nc-[0,.002,0])/[.017,.012,.022])**2).sum(1))
for _ in range(14): V=V+(Ad@V-V)*(.55*ns)[:,None]
# --- 瞳の向き
G={}
for e in('L','R'):
    c=C if e=='L' else C*M; R=SR[0]; ir=np.array(cont[e]['front']['ir'],float); p=(np.r_[ir[0],-ir[1]]-TT[0][:2])/Ss[0]; cv=R@c; dxy=p-cv[:2]; g=np.r_[dxy,np.sqrt(max(r**2-dxy@dxy,1e-9))]/r; G[e]=R.T@g; print(e,'瞳の向き（頭の座標）',G[e].round(3))
np.savez('head2.npz',v=V,v0=V0,f=f,att=att,C=C,r=r,gL=G['L'],gR=G['R'],up=tg['up'],lo=tg['lo'],Xp=eyefix(Xp))
if 1:
    def ball(c,g):
        n,m_=48,96; th=np.linspace(0,np.pi,n+1); ph=np.arange(m_)/m_*2*np.pi; p=np.stack([np.sin(th)[:,None]*np.cos(ph),np.sin(th)[:,None]*np.sin(ph),np.cos(th)[:,None]*np.ones(m_)],2).reshape(-1,3); i=np.arange(n*m_).reshape(n,m_); j=np.roll(i,-1,1); return p,np.concatenate([np.stack([i,i+m_,j+m_],2),np.stack([i,j+m_,j],2)]).reshape(-1,3)
    bp,bf=ball(0,0); P=np.vstack([V,bp*r+C,bp*r+C*M]); F=np.vstack([f,bf+len(V),bf+len(V)+len(bp)]); N=vnorm(P,F); irc=np.r_[np.zeros(len(V)),bp@G['L'],bp@G['R']]
    N[len(V):]=np.vstack([bp,bp])
    def shot(R,s,T,W,H):
        p=s*P@R.T+T; n=N@R.T; fb,bc,zb=raster(np.stack([p[:,0],-p[:,1]],1),p[:,2],F,W,H); m=fb>=0; nn=(n[F[fb[m]]]*bc[m][...,None]).sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); im=np.zeros((H,W,3)); im[:]=50; sh=np.clip(nn@np.array([.3,.45,.84]),0,1)*.8+.15; ic=(irc[F[fb[m]]]*bc[m]).sum(1); col=np.where((fb[m]>=len(f))[:,None],np.where(ic[:,None]>np.cos(np.arcsin(.0095/r)),np.array([30,40,70.]),np.array([240,240,240.])),np.array([160,180,220.])); im[m]=col*sh[:,None]; return im.astype(np.uint8)
    o=[]
    for i,(n,a) in enumerate((('front',cv2.imread(S+'n9/R00_0.png')),('close',cv2.imread('close.png')))):
        if a is None: continue # 見くらべ用の設定画がない時
        im=shot(SR[i],Ss[i],TT[i],a.shape[1],a.shape[0]); mix=cv2.addWeighted(a,.5,im,.5,0); L_=np.load(f'lm_{n}.npy'); c=L_.mean(0)[:2].astype(int); r_=int(np.ptp(L_[:,1])*.62); cr=lambda z: cv2.resize(cv2.copyMakeBorder(z,r_,r_,r_,r_,cv2.BORDER_CONSTANT)[c[1]:c[1]+2*r_,c[0]:c[0]+2*r_],(600,600),interpolation=cv2.INTER_CUBIC); o+=[cr(a),cr(im),cr(mix)]
    from scipy.spatial.transform import Rotation as Ro
    b=[shot(Ro.from_euler('y',d_,degrees=True).as_matrix(),2300,np.array([300,-300,0.]),600,600) for d_ in(0,-45,-90)]
    cv2.imwrite(S+'ev/P.jpg',np.vstack([np.hstack(o[i:i+3]) for i in range(0,len(o),3)]+[np.hstack(b)]))
