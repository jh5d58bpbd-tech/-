from yomi import *
import os; f=PP+'aya.bin'; h,q,F,uv=yomu(f); tx=cv2.imread(PP+'aya.webp'); P=q['p']/32767*2
wt=np.zeros((len(P),19)); np.add.at(wt,(np.arange(len(P))[:,None],q['k']),q['w']/255.); print('骨ごとの重み',wt.sum(0).round())
c=tx[(uv[:,1]*2047).astype(int),(uv[:,0]*2047).astype(int)].astype(int); 
# つながりで分ける
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
_,wi=np.unique(q['p'],axis=0,return_inverse=True); wi=wi.ravel(); W=wi[F]; g=coo_matrix((np.ones(len(W)*2),(np.r_[W[:,0],W[:,1]],np.r_[W[:,1],W[:,2]])),shape=(wi.max()+1,)*2); n,lb=connected_components(g,False); L=lb[wi]
for i in np.argsort(-np.bincount(L))[:14]: s=L==i; print(i,s.sum(),P[s].min(0).round(2),P[s].max(0).round(2),'骨',wt[s].mean(0).argsort()[::-1][:4],wt[s].mean(0).max().round(2),'色',c[s].mean(0).round())
np.save('sk/L.npy' if os.path.isdir('sk') else 'L.npy',L)
o=[]; T=1.72; 
for v in range(4):
    a=cv2.imread(f'../n9/K01_{v}.png',-1); m=a[...,3:]/255.; g=(a[...,:3]*m+90*(1-m)).astype(np.uint8); g=cv2.resize(g,(1000,1200),interpolation=cv2.INTER_AREA)
    x,z={0:(P[:,0],P[:,2]),1:(P[:,2],-P[:,0]),2:(-P[:,0],-P[:,2]),3:(-P[:,2],P[:,0])}[v]; fb,bc,_=raster(np.stack([500+x/T*1200,1200-P[:,1]/T*1200],1),z,F,1000,1200); mm=fb>=0; t=(uv[F[fb[mm]]]*bc[mm][...,None]).sum(1)*2047; r=np.full_like(g,90); r[mm]=tx[t[:,1].astype(int),t[:,0].astype(int)]; k=cv2.dilate(mm.astype(np.uint8),np.ones((3,3)))-mm; g2=g.copy(); g2[k>0]=(0,255,255); o.append(np.vstack([g2[:700,200:800],r[:700,200:800]]))
cv2.imwrite('../ev/w5.jpg',np.hstack(o))
