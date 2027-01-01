# サクラの着物：袖に写りこんだ手の絵と横線、手に写りこんだ着物の色を、前と後ろの設定画から塗り直す: python nuri1.py → aya_n.webp
from yomi import *
S0='/tmp/claude-0/s/068880560709/scratchpad/'; u=1.72/1200; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
h,q,F,uv=yomu(S0+'sk/moto/aya.bin'); L=np.load(S0+'sk/L.npy'); tx=cv2.imread(S0+'sk/moto/aya.webp').astype(np.float32); P=q['p']/32767*2; N=q['n']/127.; R=2048
p2=uv*R; fb=np.full((R,R),-1); bc=np.zeros((R,R,3),np.float32)
for G in(F,F[:,::-1]): f_,b_,_=raster(p2,np.zeros(len(P)),G,R,R); m=(f_>=0)&(fb<0); fb[m]=f_[m]; bc[m]=b_[m] if G is F else b_[m][:,::-1]
m=fb>=0; print('絵の被い',m.mean().round(3)); f=F[fb[m]]; b=bc[m][...,None]; Pq=(P[f]*b).sum(1); Nq=(N[f]*b).sum(1); Nq/=np.linalg.norm(Nq,axis=1,keepdims=True)+1e-9; lb=L[f[:,0]]; col=tx[m]; x=Pq[:,0]/u+500; y=1200-Pq[:,1]/u
A={k:cv2.imread(S0+f'n9/K01_{i}.png',-1) for k,i in(('f',0),('b',2))}
def smp(a,X,Y):
    X=(X*2).astype(np.float32); Y=(Y*2).astype(np.float32); return np.concatenate([cv2.remap(a,X[j:j+30000,None],Y[j:j+30000,None],1).reshape(-1,a.shape[2]) for j in range(0,len(X),30000)]).astype(np.float32)
def fuku(v): # 袖の布だけ残し、手・背景・影はいちばん近い布の色でうめる
    a=A[v]; c=a[...,:3].astype(int); sk=(c[...,2]>c[...,1]+12)&(c[...,1]>c[...,0]-8)&(c[...,2]>95)&(np.ptp(c,axis=2)<95)&(c[...,1]>70); sk=cv2.morphologyEx(sk.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8)); ng=(cv2.erode((a[...,3]>200).astype(np.uint8),np.ones((13,13)))==0)|(cv2.dilate(sk,np.ones((15,15)))>0); o=cv2.inpaint(a[1000:1560,:,:3],ng[1000:1560].astype(np.uint8)*255 if 0 else np.zeros((560,2000),np.uint8),3,cv2.INPAINT_TELEA) if 0 else a[...,:3].copy(); _,l=cv2.distanceTransformWithLabels(ng.astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(~ng); t=np.zeros((l.max()+1,2),int); t[l[ys,xs]]=np.c_[ys,xs]; return o[t[l][...,0],t[l][...,1]]
nu={v:fuku(v) for v in 'fb'}
for n,cx in((1,-1),(18,1)): # 袖
    s=np.where(lb==n)[0]; X,Y=x[s],y[s]; nz=Nq[s,2]; nh=np.hypot(Nq[s,0],nz)+.25; gr=(Nq[s,0]/nh)**2*16; Xi=X-gr*np.tanh(Nq[s,0]*4); nz=nz/nh; cf=smp(nu['f'],Xi+10,Y); cb=smp(nu['b'],1000-Xi,Y); w=ss(-.25,.25,nz)[:,None]; new=cf*w+cb*(1-w); k=(ss(556,574,Y)*ss(752,716,Y)*ss(0,14,(X-500)*cx-np.interp(Y,[560,750],[105,95])))[:,None]; col[s]=col[s]*(1-k)+new*k
a=A['f']; c=a[...,:3].astype(int); sk=(c[...,2]>c[...,1]+14)&(c[...,1]>c[...,0]-4)&(c[...,2]>105)&(np.ptp(c,axis=2)<95)&(c[...,1]>75)&(a[...,3]>220); sk=cv2.erode(cv2.morphologyEx(sk.astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7),np.uint8)),np.ones((5,5))); _,l=cv2.distanceTransformWithLabels(1-sk,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(sk>0); t=np.zeros((l.max()+1,2),int); t[l[ys,xs]]=np.c_[ys,xs]; TE=cv2.GaussianBlur(a[...,:3][t[l][...,0],t[l][...,1]],(0,0),1.5)
for n in(0,20): # 手の甲の裏がわ
    s=np.where(lb==n)[0]; c=col[s]; cf=smp(TE,x[s]+10,y[s]); ok=(c[:,2]>c[:,1]+6)&(c[:,1]>c[:,0]-14)&(c[:,2]>90); med=np.median(c[ok&(Nq[s,2]>.2)],0); g=cf; bad=~((g[:,2]>g[:,1]+6)&(g[:,1]>g[:,0]-14)&(g[:,2]>90)); g=np.where(bad[:,None],med*.9,g*.55+med*.42); k=ss(.25,-.05,Nq[s,2])[:,None]; c=np.where((~ok)[:,None]&(Nq[s,2:3]<.5),g,c); col[s]=c*(1-k)+g*k
o=np.zeros((R,R,3),np.float32); o[m]=col; _,l=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(m); t=np.zeros((l.max()+1,2),int); t[l[ys,xs]]=np.c_[ys,xs]; o=o[t[l][...,0],t[l][...,1]].clip(0,255).astype(np.uint8); cv2.imwrite(S0+'sk/aya_n.png',o)
