# 頭の元の形を作り、同じ検出器で 468 点を面の上に写す
from ko import *; from lm import find; import sys
def build(sex,eth):
    V,Q,G,vt=mh(sex,eth,uv=True); att=np.stack([tmask(n,vt) for n in('lips','inside-mouth','ears')],1); V=np.hstack([V,att]); body=G=='body'; y=V[:,1]; jn=lambda a,b:V[a:b,:3].mean(0); neck,head=jn(14534,14542),jn(14070,14078); eL,eR=jn(13606,13614),jn(13614,13622); print('neck',neck,'head',head,'eye',eL,eR,'top','')
    y0=neck[1]-.075; keep=(V[Q][:,:,1].min(1)>y0)&(np.abs(V[Q][:,:,0]).max(1)<.13); H=Q[body&keep]; E=Q[(G=='helper-l-eye')|(G=='helper-r-eye')]
    v,q,_=compact(V,H); v,q=cc(v,q); v,q=cc(v,q); q=q[v[q][:,:,4].mean(1)<.5]; f=tri(q); ve,qe,_=compact(V,E); ve,qe=cc(ve,qe); fe=tri(qe); return v[:,:3],f,ve[:,:3],fe,dict(att=v[:,3:],neck=neck,head=head,eL=eL,eR=eR)
if __name__=='__main__':
    o=[]
    for sex,eth in(('female','asian'),('male','caucasian'),('female','african')):
        v,f,ve,fe,J=build(sex,eth); P=np.vstack([v,ve]); F=np.vstack([f,fe+len(v)]); c=(J['eL']+J['eR'])/2; s=5000; W=H=1400
        p2=np.stack([W/2+(P[:,0]-c[0])*s,H/2-(P[:,1]-c[1]+.03)*s],1); N=vnorm(P,F); fb,bc,zb=raster(p2,P[:,2],F,W,H); m=fb>=0; n=(N[F[fb[m]]]*bc[m][...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True); L=np.array([.3,.45,.84]); sh=np.clip(n@L,0,1)*.75+.2; im=np.zeros((H,W,3)); im[:]=60; col=np.where((fb[m]>=len(f))[:,None],np.array([225,225,225.]),np.array([150,175,215.])); 
        A=np.vstack([J['att'],np.zeros((len(ve),3))]); lp=(A[F[fb[m]]]*bc[m][...,None]).sum(1); col=col*(1-lp[:,:1])+np.array([90,70,190.])*lp[:,:1]; col=col*(1-lp[:,1:2])+np.array([30,20,60.])*lp[:,1:2]; im[m]=col*sh[:,None]
        for e in(J['eL'],J['eR']): cv2.circle(im,(int(W/2+(e[0]-c[0])*s),int(H/2-(-.0+e[1]-c[1]+.03)*s)),28,(40,40,60),-1)
        im=im.clip(0,255).astype(np.uint8); L,sc=find(im,700,760,450); print(sex,eth,len(P),len(F),'score',sc)
        gx=L[:,0].clip(0,W-1).astype(int); gy=L[:,1].clip(0,H-1).astype(int); zz=zb[gy,gx]; ok=zz>-1; print('面に乗った点',ok.sum())
        np.savez(D+f'tpl_{sex}_{eth}.npz',v=v,f=f,ve=ve,fe=fe,l=np.stack([(L[:,0]-W/2)/s+c[0],c[1]-.03-(L[:,1]-H/2)/s,zz],1),ok=ok,lz=L[:,2]/s,**J); q=im.copy(); [cv2.circle(q,(int(a),int(b)),3,(0,255,0),-1) for a,b,_ in L]; o.append(np.vstack([im,q])[:, 150:1250])
    cv2.imwrite(S+'ev/P.jpg',cv2.resize(np.hstack(o),None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA))
