# 四方向の絵を、見えている面へ焼く。粗い色はなだらかに、細かい筆致は一枚の絵だけから取る
import sys,json,time; from ko import *; from spec import SP; from scipy.spatial import cKDTree; t0=time.time()
k=sys.argv[1]; RES=int(sys.argv[2]) if len(sys.argv)>2 else 2048; c=SP[k]; z=np.load(D+f'low_{k}.npz'); P,N,F,uv,part=[z[a] for a in('P','N','F','uv','part')]; names=[str(a) for a in z['names']]; lz=np.load(D+f'lab_{k}.npz'); LB,C=lz['L'],lz['C']; IM=[cv2.imread(f'{D}W{k}_{v}.png',-1) for v in range(4)]; T=1.72; u=T/2400; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
AL=dict(head=(1,2),hair=(2,),core=(3,),armR=(5,),armL=(6,),legR=(7,),legL=(7,),orn=(4,),city=(4,),specs=(9,),phones=(4,),bun=(8,),pine=(4,)); AL.update(c.get('al',{}))
fb,bc,_=raster(uv*RES,np.zeros(len(uv)),F,RES,RES); m=fb>=0; f=F[fb[m]]; b=bc[m][...,None]; Pq=(P[f]*b).sum(1); Nq=(N[f]*b).sum(1); Nq/=np.linalg.norm(Nq,axis=1,keepdims=True)+1e-9; pq=part[f[:,0]]; print('texels',m.sum())
yaw=np.radians(c.get('headyaw',0)); piv=np.array(c.get('piv',(0,0,0)),float); RY=lambda a:np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
def proj(Q,v): return np.stack([[Q[:,0]/u+C[0],Q[:,2]/u+C[1],-Q[:,0]/u+C[2],-Q[:,2]/u+C[3]][v],2400-Q[:,1]/u],1),[Q[:,2],-Q[:,0],-Q[:,2],Q[:,0]][v]
def at(im,p,inter=cv2.INTER_CUBIC):
    o=[]; ch=im.shape[2] if im.ndim==3 else 0
    for i in range(0,len(p),30000): o.append(cv2.remap(im,(p[i:i+30000,0]-.5).astype(np.float32).reshape(-1,1),(p[i:i+30000,1]-.5).astype(np.float32).reshape(-1,1),inter,borderMode=cv2.BORDER_REPLICATE).reshape((-1,ch) if ch else (-1,)))
    return np.concatenate(o)
hid=[i for i,n in enumerate(names) if n in ('head',)+tuple(c.get('turnparts',()))] if yaw else []
Lo=np.zeros((len(Pq),3)); wl=np.zeros(len(Pq)); Hi=np.zeros((len(Pq),3)); wh=np.zeros(len(Pq))
for v,inp in [(0,0),(1,0),(2,0),(3,0),(1,1),(3,1)]:
    # 深さ
    p2,dz=proj(P,v); zb=raster(p2,dz,F,2000,2400)[2]
    if yaw and v in(1,3): P1=(P-piv)@RY(-yaw).T+piv; p3,d3=proj(P1,v); zb3=raster(p3,d3,F,2000,2400)[2]
    im=IM[v][...,:3].astype(np.float32)
    if inp: # 横の絵で腕に隠れた服は、まわりの模様をつないで補う
        am=(np.isin(LB[v],(5,6))).astype(np.uint8); am=cv2.dilate(am,np.ones((9,9))); sm=cv2.resize(IM[v][...,:3],(500,600),interpolation=cv2.INTER_AREA); ms=cv2.resize(am,(500,600),interpolation=cv2.INTER_NEAREST); ms|=(cv2.resize(LB[v],(500,600),interpolation=cv2.INTER_NEAREST)==0).astype(np.uint8)*0; im=cv2.resize(cv2.inpaint(sm,ms,5,cv2.INPAINT_TELEA),(2000,2400),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    for i,n in enumerate(names):
        s=pq==i
        if inp and n not in('core','legR','legL'): continue
        if not s.any(): continue
        ok=np.isin(LB[v],AL.get(n,(3,))) if not inp else am>0; sk=None
        for vv,pp in c.get('skip',{}).get(n,[]):
            if vv==v: mk=np.zeros(ok.shape,np.uint8); cv2.fillPoly(mk,[np.array(pp,np.int32)],1); sk=np.minimum(sk,cv2.distanceTransform((mk==0).astype(np.uint8),cv2.DIST_L2,5)) if sk is not None else cv2.distanceTransform((mk==0).astype(np.uint8),cv2.DIST_L2,5)
        if n=='core' and v in(1,3): ok[:c.get('capy',560)]|=np.isin(LB[v],(5,6))[:c.get('capy',560)]
        if ok.sum()<50 or n in c.get('flat',{}): continue
        Q,Nn=Pq[s],Nq[s]; zz=zb
        if i in hid and v in(1,3): Q=(Q-piv)@RY(-yaw).T+piv; Nn=Nn@RY(-yaw).T; zz=zb3
        p,dd=proj(Q,v); nd=[Nn[:,2],-Nn[:,0],-Nn[:,2],Nn[:,0]][v]; ok8=ok.astype(np.uint8); dist=np.minimum(cv2.distanceTransform(ok8,cv2.DIST_L2,5),np.maximum(cv2.distanceTransform((LB[v]>0).astype(np.uint8),cv2.DIST_L2,5)-c.get('edge',4),0) if n!='orn' else 99)
        # 塗り分けの外へは色を持ち出さない：外側は近くの色で延ばしておく
        okf=(dist>2.0).astype(np.float32); a=im*okf[...,None]; col=im.copy(); done=dist>2.0
        for sg in(2,5,12): bl=cv2.GaussianBlur(a,(0,0),sg); ww=cv2.GaussianBlur(okf,(0,0),sg); g_=(~done)&(ww>.02); col[g_]=bl[g_]/ww[g_][:,None]; done|=g_
        sg=9; low=cv2.GaussianBlur(a,(0,0),sg)/np.maximum(cv2.GaussianBlur(okf,(0,0),sg),1e-3)[...,None]
        if n=='orn' and c.get('orn')=='cross':
            face=np.abs(Nn[:,2])>.5; nd=np.where(face,float(v==0),float(v==(1 if False else 3))*(Q[:,0]>0)+float(v==1)*(Q[:,0]<=0)); p=proj(np.c_[np.abs(Q[:,0]),Q[:,1:]],v)[0] if v==0 else p; dd=dd+9
        gi=np.clip(p.astype(int),0,[1999,2399]); er=c.get('tol',{}).get(n,.03 if 'autolegs' in c and n in('core','legR','legL') else .010); nm=c.get('nmin',.06) if n!='head' else {0:.18}.get(v,.1); vis=ss(-er*1.6,-er,dd-zz[gi[:,1],gi[:,0]]); vis=vis if n in c.get('noxray',('head','hair','orn')) else np.maximum(vis,.08); di=at(dist,p,cv2.INTER_LINEAR); lb=ss(.3,4.,di)*(ss(0,20.,at(sk,p,cv2.INTER_LINEAR)) if sk is not None else 1); w=vis*lb*ss(nm,max(.55,nm+.3),nd)*nd.clip(0,1)
        vis=vis*.05 if inp else vis; w=w*(.05 if inp else 1); bias=c.get('bias',{}).get(n,{0:4.} if n=='head' else {0:1.5,2:1.3} if n not in('armR','armL') else {}); w=w*bias.get(v,1.)
        cl=at(col,p); lw=at(low,p); idx=np.where(s)[0]; Lo[idx]+=lw*(w**1.3)[:,None]; wl[idx]+=w**1.3; Hi[idx]+=(cl-lw)*(w**5)[:,None]; wh[idx]+=w**5
good=wl>.012; print('絵の色が届いた割合 %.3f'%good.mean(),{n:round(float(good[pq==i].mean()),3) for i,n in enumerate(names) if (pq==i).any()}); col=Lo/np.maximum(wl,1e-9)[:,None]+Hi/np.maximum(wh,1e-30)[:,None]
for i in range(len(names)): # 届かない所は、同じ部位の近くの色
    s=pq==i; a=np.where(s&good)[0]; q=np.where(s&~good)[0]
    if names[i] in c.get('flat',{}): col[s]=c['flat'][names[i]]; continue
    if len(q) and len(a): a=a if len(a)<9000 else np.random.default_rng(3).choice(a,9000,False); dd,ix=cKDTree(Pq[a]).query(Pq[q],k=16,workers=4); w=1/(dd+.008)**2; w/=w.sum(1,keepdims=True); col[q]=(col[a][ix]*w[...,None]).sum(1)*c.get('shadow',.95 if 'autolegs' in c else .8)
img=np.zeros((RES,RES,3),np.float32); img[m]=col.clip(0,255); fill=m.copy()
dd,ix=cv2.distanceTransformWithLabels((~fill).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros((ix.max()+1,3),np.float32); lut[ix[fill]]=img[fill]; img=lut[ix]
if 'post' in c: img=c['post'](img)
cv2.imwrite(D+f'col_{k}.png',img.clip(0,255).astype(np.uint8)); print('焼けた %.0f秒'%(time.time()-t0))
