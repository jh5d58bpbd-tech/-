"""髪・肌・服の境目を、立体の溝（へこんだ稜）に沿って引き直す"""
from g1 import *; from scipy.sparse import coo_matrix,diags; from scipy.sparse.linalg import spsolve,splu; from scipy.sparse.csgraph import connected_components
lab=Z['lab'].copy(); n=len(P); HAIR,SKIN,BODY=0,1,2
E=np.unique(np.sort(np.vstack([F[:,:2],F[:,1:],F[:,[2,0]]]),1),axis=0); d=P[E[:,1]]-P[E[:,0]]; L=np.linalg.norm(d,axis=1)+1e-9
adj=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); D=diags(1/np.maximum(np.asarray(adj.sum(1)).ravel(),1)); A_=D@adj
def smooth(x,k):
    for _ in range(k): x=.5*x+.5*(A_@x)
    return x
Ns=smooth(N,2); Ns/=np.linalg.norm(Ns,axis=1,keepdims=True); k=((Ns[E[:,1]]-Ns[E[:,0]])*d).sum(1)/L; w=np.exp(-np.maximum(-k,0)*22)+1e-4
x,y,z,M=faceframe(P); yy=P[:,1]
def seen(ext):
    a=np.radians(ext); q=np.stack([(x-500)/7500,(500-y)/7500,z],1)@np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]).T; u=q[:,0]*7500+500; v=500-q[:,1]*7500; kk=yy[F].min(1)>.72
    W=1300; p=np.stack([u*.8+100,v*.8+100],1); fb,bc,zb=raster(p,q[:,2],F[kk],W,W); g=np.clip(p.astype(int),0,W-1); return u,v,q[:,2]>zb[g[:,1],g[:,0]]-.0035
def poly(u,v,ok,pts):
    m=np.zeros((1400,1400),np.uint8); cv2.fillPoly(m,[np.array(pts,np.int32)+150],1); i=np.clip((np.stack([u,v],1)+150).astype(int),0,1399); return ok&(m[i[:,1],i[:,0]]>0)
s=np.full(n,-1); mx=C.max(1); sat=(mx-C.min(1))/(mx+1e-6)
f=seen(0); r=seen(75); l=seen(-60)
s[(yy>.955)]=HAIR
s[poly(*f,[(630,70),(470,215),(340,330),(230,410),(130,520),(0,500),(60,150),(300,-60),(600,-60)])]=HAIR
s[poly(*r,[(560,120),(610,270),(680,390),(860,490),(960,480),(900,250),(780,70),(620,20)])]=HAIR
s[poly(*r,[(1030,300),(1130,300),(1150,700),(1090,800),(1040,760),(1060,560)])]=HAIR
s[poly(*f,[(600,150),(540,250),(450,350),(360,500),(270,570),(235,700),(250,780),(400,880),(560,905),(640,860),(700,760),(740,600),(740,430),(700,300),(640,170)])]=SKIN
s[poly(*r,[(500,130),(420,170),(330,280),(340,900),(560,900),(860,740),(870,640),(800,560),(620,420),(560,280)])]=SKIN
s[poly(*r,[(930,540),(1000,500),(1060,540),(1060,600),(950,650),(900,620)])]=SKIN
s[poly(*f,[(284,947),(356,976),(558,1005),(413,1048),(334,1062)])]=SKIN
blue=(C[:,0]>C[:,2]*1.35)|((mx<.5)&(sat>.15)); silver=(mx>.62)&(sat<.22)
bs=smooth(blue.astype(float),8); hs=smooth(silver.astype(float),8); lo=(yy<.845)&(s<0)
s[lo&(hs>.93)&(yy>.52)]=HAIR; s[lo&(bs>.95)]=BODY; s[(yy>.83)&(s<0)&(hs>.97)&(yy>.9)]=HAIR
b150=seen(150); v6=seen(60)
hc=(yy>.80)&(s==BODY); s[hc]=-1
s[poly(*f,[(740,850),(820,830),(830,960),(790,1020),(740,980)])]=HAIR; s[poly(*v6,[(880,1000),(1000,880),(1080,840),(1180,900),(1130,960),(980,1010)])]=HAIR; s[poly(*v6,[(230,830),(300,830),(300,1000),(230,1130),(170,1160),(200,1000)])]=HAIR
s[poly(*f,[(645,105),(612,140),(630,165),(655,150)])]=SKIN; s[poly(*f,[(215,930),(290,960),(300,1010),(215,1010)])]=BODY
s[poly(*f,[(255,1130),(640,1120),(645,1220),(255,1220)])&(smooth(silver.astype(float),8)<.3)]=BODY; s[poly(*f,[(920,1060),(1000,1010),(1080,1060),(1130,1180),(950,1180)])]=BODY; s[poly(*b150,[(140,1080),(300,1130),(700,1230),(1150,1240),(1150,1300),(100,1300)])]=BODY
s[poly(*r,[(760,960),(900,940),(1100,1000),(1100,1080),(800,1060)])]=BODY
zone=yy>.60; ee=zone[E].all(1); 
s[(~zone)]=np.where(lab[~zone]>2,2,lab[~zone]) if False else s[~zone]
idx=np.where(zone)[0]; mp=np.full(n,-1); mp[idx]=np.arange(len(idx)); a,b=mp[E[ee,0]],mp[E[ee,1]]; ww=w[ee]; m=len(idx); G=coo_matrix((np.r_[ww,ww],(np.r_[a,b],np.r_[b,a])),shape=(m,m)).tocsr(); La=diags(np.asarray(G.sum(1)).ravel()+1e-7)-G; sz=s[idx]; u=sz<0
lu=splu(La[u][:,u].tocsc()); X=np.stack([lu.solve(-(La[u][:,~u]@(sz[~u]==c).astype(float))) for c in range(3)],1); pr=np.zeros((n,3)); pr[idx[~u],sz[~u]]=1; pr[idx[u]]=X; res=sz.copy(); res[u]=X.argmax(1); print('seeds',np.bincount(s+1),'solved',np.bincount(res))
old=lab.copy(); arm=(old>=3); new=old.copy(); new[idx]=res; new[arm&(new!=HAIR)]=old[arm&(new!=HAIR)]; keep=arm&zone&(old!=new); new[keep]=np.where(yy[keep]>.76,new[keep],old[keep])
# 小さな飛び地を直す
for v in (HAIR,SKIN,BODY,3,4):
    e=E[(new[E]==v).all(1)]; _,c=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n))); cs=np.bincount(c); sm=(new==v)&(cs[c]<(250 if v==0 else 1200))
    for _ in range(80):
        if not sm.any(): break
        vt=np.stack([A_@((new==q)&~sm).astype(float) for q in range(8)],1); ok=sm&(vt.max(1)>0); new[ok]=vt.argmax(1)[ok]; sm&=~ok
np.savez(S+'y4/seg.npz',pr=pr,**{**{k:Z[k] for k in Z},'lab':new})
LC=np.array([[230,230,230],[140,170,240],[150,110,40],[60,160,60],[60,60,200],[200,80,160],[160,60,220],[0,0,0]],float)
kk=P[F][:,:,1].min(1)>.70; im=[ff(P,N,F[kk],LC[new],e) for e in (0,60,-60,150)]; cv2.imwrite(S+'ev/P.jpg',np.vstack([np.hstack(im[:2]),np.hstack(im[2:])]))
