# 四方向の絵を、見えている面へ焼く。粗い色はなだらかに、細かい筆致は一枚の絵だけから取る
import sys,json,time,pickle; from ko import *; from spec import SP; from scipy.spatial import cKDTree; t0=time.time()
k=sys.argv[1]; RES=int(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2].isdigit() else 2048; c=SP[k]; z=np.load(D+f'low_{k}.npz'); P,N,F,uv,part=[z[a] for a in('P','N','F','uv','part')]; F=F[~z['tuft'][F[:,0]]] if 'tuft' in z.files else F; names=[str(a) for a in z['names']]; lz=np.load(D+f'lab_{k}.npz'); LB,C=lz['L'],lz['C']; IM=[cv2.imread(f'{D}W{k}_{v}.png',-1) for v in range(4)]; T=1.72; u=T/2400; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
AL=dict(head=(1,2),hair=(2,),core=(3,),armR=(5,),armL=(6,),legR=(7,),legL=(7,),orn=(4,),city=(4,),specs=(9,),phones=(4,),bun=(8,),pine=(4,),bow=(8,),drops=(4,),lock=(2,),charm=(4,),palmR=(10,),palmL=(10,)); AL.update(c.get('al',{}))
fb,bc,_=raster(uv*RES,np.zeros(len(uv)),F,RES,RES); m=fb>=0; f=F[fb[m]]; b=bc[m][...,None]; Pq=(P[f]*b).sum(1); Nq=(N[f]*b).sum(1); Nq/=np.linalg.norm(Nq,axis=1,keepdims=True)+1e-9; pq=part[f[:,0]]; print('texels',m.sum())
yaw=np.radians(c.get('headyaw',0)); piv=np.array(c.get('piv',(0,0,0)),float); RY=lambda a:np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
TWP=pickle.load(open(D+f'vol_{k}.pkl','rb')).get('TW'); TN=('head','hair','drops','lock','orn','plock')
def twist(P):
    a=TWP['th']*ss(TWP['y0'],TWP['y1'],P[...,1]); x,z=P[...,0]-TWP['px'],P[...,2]-TWP['pz']; return np.stack([TWP['px']+x*np.cos(a)+z*np.sin(a),P[...,1],TWP['pz']-x*np.sin(a)+z*np.cos(a)],-1)
def proj(Q,v): return np.stack([[Q[:,0]/u+C[0],Q[:,2]/u+C[1],-Q[:,0]/u+C[2],-Q[:,2]/u+C[3]][v],2400-Q[:,1]/u],1),[Q[:,2],-Q[:,0],-Q[:,2],Q[:,0]][v]
def at(im,p,inter=cv2.INTER_CUBIC):
    o=[]; ch=im.shape[2] if im.ndim==3 else 0
    for i in range(0,len(p),30000): o.append(cv2.remap(im,(p[i:i+30000,0]-.5).astype(np.float32).reshape(-1,1),(p[i:i+30000,1]-.5).astype(np.float32).reshape(-1,1),inter,borderMode=cv2.BORDER_REPLICATE).reshape((-1,ch) if ch else (-1,)))
    return np.concatenate(o)
hid=[i for i,n in enumerate(names) if n in ('head',)+tuple(c.get('turnparts',()))] if yaw else []
Lo=np.zeros((len(Pq),3)); wl=np.zeros(len(Pq)); Hi=np.zeros((len(Pq),3)); wh=np.zeros(len(Pq))
MIR=TWP is not None
for v,inp in [(0,0),(1,0),(2,0),(3,0),(1,1),(3,1)]:
    # 深さ
    if TWP and v==0: tm=np.isin(part,[i for i,n in enumerate(names) if n in TN]); PT_=np.where(tm[:,None],twist(P),P); p2,dz=proj(PT_,0)
    else: p2,dz=proj(P,v)
    zb=raster(p2,dz,F,2000,2400)[2]
    if yaw and v in(1,3): P1=(P-piv)@RY(-yaw).T+piv; p3,d3=proj(P1,v); zb3=raster(p3,d3,F,2000,2400)[2]
    im=IM[v][...,:3].astype(np.float32)
    if inp: # 横の絵で腕に隠れた服は、まわりの模様をつないで補う
        am=(np.isin(LB[v],(5,6))).astype(np.uint8); am=cv2.dilate(am,np.ones((9,9))); sm=cv2.resize(IM[v][...,:3],(500,600),interpolation=cv2.INTER_AREA); ms=cv2.resize(am,(500,600),interpolation=cv2.INTER_NEAREST); ms|=(cv2.resize(LB[v],(500,600),interpolation=cv2.INTER_NEAREST)==0).astype(np.uint8)*0; im=cv2.resize(cv2.inpaint(sm,ms,5,cv2.INPAINT_TELEA),(2000,2400),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    for i,n in enumerate(names):
        s=pq==i
        if inp and (n not in('core','legR','legL') or n in c.get('wrapfb',{})): continue
        if not s.any(): continue
        ok=np.isin(LB[v],AL.get(n,(3,))) if not inp else am>0; sk=None
        if n=='head' and c.get('ylab') and not inp: import yl; hh_=yl.hair(v)[1]; ok&=(LB[v]==1)|(cv2.morphologyEx(hh_.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((13,13)))>0)
        for vv,pp in c.get('skip',{}).get(n,[]):
            if vv==v: mk=np.zeros(ok.shape,np.uint8); cv2.fillPoly(mk,[np.array(pp,np.int32)],1); sk=np.minimum(sk,cv2.distanceTransform((mk==0).astype(np.uint8),cv2.DIST_L2,5)) if sk is not None else cv2.distanceTransform((mk==0).astype(np.uint8),cv2.DIST_L2,5)
        if n=='core' and n in c.get('wrapfb',{}) and v in(1,3): sk=cv2.distanceTransform((~np.isin(LB[v],(5,6,10))).astype(np.uint8),cv2.DIST_L2,5)*.42
        if n=='core' and v in(1,3): ok[:c.get('capy',560)]|=np.isin(LB[v],(5,6))[:c.get('capy',560)]
        ob=ok
        if c.get('wide') and not inp and n in('core','armR','armL') and v in(0,2): ok=np.isin(LB[v],(1,3,5,6) if n=='core' else (3,5) if n=='armR' else (3,6)); ok[c.get('widey',2400):]=np.isin(LB[v],(1,3))[c.get('widey',2400):] if n=='core' else ok[c.get('widey',2400):] # 境目は、実際に見えている方の絵
        if ok.sum()<50 or n in c.get('flat',{}): continue
        Q,Nn=Pq[s],Nq[s]; zz=zb
        if i in hid and v in(1,3): Q=(Q-piv)@RY(-yaw).T+piv; Nn=Nn@RY(-yaw).T; zz=zb3
        if MIR and v==0 and n in('head','hair'): # 絵で向こうを向いた半分は、手前の半分を鏡にうつす
            sg=-np.sign(TWP['th']); xx_=(Q[:,0]-TWP['px'])*sg; fl=xx_<(-c.get('hairmir',0)*u*ss(125,150,2400-Q[:,1]/u) if n=='hair' else 0); Q=Q.copy(); Nn=Nn.copy(); Q[fl,0]=2*TWP['px']-Q[fl,0]; Nn[fl,0]*=-1
        if TWP and v==0 and n in TN: q1=twist(Q+Nn*1e-3); Q=twist(Q); Nn=(q1-Q)*1e3
        p,dd=proj(Q,v); nd=[Nn[:,2],-Nn[:,0],-Nn[:,2],Nn[:,0]][v]; ok8=ok.astype(np.uint8); dist=np.minimum(cv2.distanceTransform(ok8,cv2.DIST_L2,5),np.maximum(cv2.distanceTransform((LB[v]>0).astype(np.uint8),cv2.DIST_L2,5)-c.get('edgev',{}).get((n,v),c.get('edge',4)),0) if n!='orn' else 99)
        # 塗り分けの外へは色を持ち出さない：外側は近くの色で延ばしておく
        okf=(dist>2.0).astype(np.float32); a=im*okf[...,None]; col=im.copy(); done=dist>2.0
        for sg in(2,5,12): bl=cv2.GaussianBlur(a,(0,0),sg); ww=cv2.GaussianBlur(okf,(0,0),sg); g_=(~done)&(ww>.02); col[g_]=bl[g_]/ww[g_][:,None]; done|=g_
        sg=9; low=cv2.GaussianBlur(a,(0,0),sg)/np.maximum(cv2.GaussianBlur(okf,(0,0),sg),1e-3)[...,None]
        if n=='orn' and c.get('orn')=='cross':
            face=np.abs(Nn[:,2])>.5; nd=np.where(face,float(v==0),float(v==(1 if False else 3))*(Q[:,0]>0)+float(v==1)*(Q[:,0]<=0)); p=proj(np.c_[np.abs(Q[:,0]),Q[:,1:]],v)[0] if v==0 else p; dd=dd+9
        if n in c.get('pull',{}) and v in(1,3): # しっぽ：輪郭の内がわの毛並みを、ふちの裏まで回す
            sk_=pickle.load(open(D+f'vol_{k}.pkl','rb'))['SK']; j_=cKDTree(sk_).query(Q[:,1:],k=8)[1]; c_=sk_[j_].mean(1); Qp=Q.copy(); Qp[:,1:]=c_+(Q[:,1:]-c_)*c['pull'][n]; p=proj(Qp,v)[0]; dd=dd+9*(nd>-.12); nd=np.where(nd>-.12,(nd+.12)/1.12+c.get('nmin',.06)+.03,-1)
        if 'inset' in c and n not in c.get('pull',{}) and n!='whisk': q_=1-ss(.02,.5,nd); p=proj(Q-Nn*(c['inset']*u*q_)[:,None],v)[0]; up_=ss(.45,.75,Nn[:,1])*(1 if v in(1,3) else ((2400-Q[:,1]/u<c.get('crown',0))&(Q[:,2]>0))); dd=dd+q_*c.get('insd',.04)+9*up_; nd=np.where(nd>-.2-.2*up_,np.maximum(nd,-.0)+(c.get('nmin',.06)+.06)*q_,nd) # ふちは、少し内がわの毛並みを回す
        gi=np.clip(p.astype(int),0,[1999,2399]); er=c.get('tol',{}).get(n,.03 if 'autolegs' in c and n in('core','legR','legL') else .010); nm=c.get('nmin',.06) if n!='head' else c.get('nminh',{0:.18}).get(v,.1); vis=ss(-er*1.6,-er,dd-zz[gi[:,1],gi[:,0]]); vis=vis if n in c.get('noxray',('head','hair','orn')) else np.maximum(vis,.08*(at(ob.astype(np.float32),p,cv2.INTER_LINEAR) if ob is not ok else 1)); di=at(dist,p,cv2.INTER_LINEAR); lb=ss(.3,4.,di)*(ss(0,20.,at(sk,p,cv2.INTER_LINEAR)) if sk is not None else 1); w=vis*lb*ss(nm,max(.55,nm+.3),nd)*nd.clip(0,1)
        vis=vis*.05 if inp else vis; w=w*(.05 if inp else 1); bias=c.get('bias',{}).get(n,{0:4.} if n=='head' else {0:1.5,2:1.3} if n not in('armR','armL') else {}); w=w*bias.get(v,1.)
        if v==0 and n=='hair' and 'hairfront' in c: a_,b_,lo_,x0_,x1_=c['hairfront']; zz_=Pq[s][:,2]/u+C[1]; w=w*(lo_+(1-lo_)*ss(a_,b_,zz_)*(1-ss(x0_,x1_,np.abs(Pq[s][:,0]-TWP['px'])/u))) 
        if v==0 and 'facebias' in c and n=='core': a_,b_,x_,zf_,k_=c['facebias']; yp=2400-Pq[s][:,1]/u; w=w*(1+k_*ss(a_-40,a_+20,yp)*(1-ss(b_-20,b_+40,yp))*(1-ss(x_-40,x_+60,np.abs(Pq[s][:,0])/u))*ss(zf_-80,zf_,Pq[s][:,2]/u))
        cl=at(col,p); lw=at(low,p); idx=np.where(s)[0]; Lo[idx]+=lw*(w**1.3)[:,None]; wl[idx]+=w**1.3; Hi[idx]+=(cl-lw)*(w**5)[:,None]; wh[idx]+=w**5
for n,ls in c.get('wrapfb',{}).items(): # 横の絵で腕に隠れた所：正面と後ろの絵の模様を、横まで回しこむ
    if n not in names: continue
    s=np.where(pq==names.index(n))[0]; Q=Pq[s]; py=2400-Q[:,1]/u; yi=np.clip((py/8).astype(int),0,299); zlo=np.full(300,9.); zhi=np.full(300,-9.); np.minimum.at(zlo,yi,Q[:,2]); np.maximum.at(zhi,yi,Q[:,2]); zlo=np.where(zlo>8,0,zlo); zhi=np.where(zhi<-8,0,zhi); t=(Q[:,2]-(zlo+zhi)[yi]/2)/np.maximum((zhi-zlo)[yi]/2,.004); acc=np.zeros((len(Q),3)); wa=np.zeros(len(Q))
    for v in(0,2):
        ok=np.isin(LB[v],ls); r_=ok.any(1); xa=np.where(r_,ok.argmax(1),0).astype(float); xb=np.where(r_,1999-ok[:,::-1].argmax(1),0).astype(float); rr=np.where(r_)[0]; xa=np.interp(np.arange(2400),rr,xa[rr]); xb=np.interp(np.arange(2400),rr,xb[rr]); xa,xb=[cv2.blur(e.reshape(-1,1).astype(np.float32),(1,15)).ravel() for e in(xa,xb)]
        okf=(cv2.distanceTransform(ok.astype(np.uint8),cv2.DIST_L2,5)>5).astype(np.float32); im=IM[v][...,:3].astype(np.float32); b1=cv2.GaussianBlur(im*okf[...,None],(0,0),7); w1=cv2.GaussianBlur(okf,(0,0),7); nl_=cv2.distanceTransformWithLabels((okf==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)[1]; nt_=np.zeros((nl_.max()+1,3),np.float32); nt_[nl_[okf>0]]=im[okf>0]; fil=np.where(okf[...,None]>0,im,np.where(w1[...,None]>.05,b1/np.maximum(w1,1e-3)[...,None],cv2.GaussianBlur(nt_[nl_],(0,0),5))); pp=proj(Q,v)[0]; Y_=np.clip(py.astype(int),0,2399); A_,B_=xa[Y_],xb[Y_]; mid=(A_+B_)/2; hf=(B_-A_)/2; tt=np.clip(t if v==0 else -t,-.3,1); dx=pp[:,0]-mid; e_=np.clip(np.abs(dx)/np.maximum(hf,1),0,1); lim=np.maximum(hf*(.72+.23*np.clip(1-tt,0,1))-6,4); x_=mid+np.sign(dx)*np.minimum(np.abs(dx),lim); cc=at(fil,np.stack([x_,pp[:,1]],1),cv2.INTER_LINEAR); g_=ss(-.22,.22,t if v==0 else -t); acc+=cc*g_[:,None]; wa+=g_
    k_=.10*(1-ss(.02,.16,wl[s]))*(ss(c.get('wrapy',0)-1,c.get('wrapy',0)+40,py) if n=='core' and 'wrapy' in c else 1); Lo[s]+=acc/np.maximum(wa,1e-6)[:,None]*k_[:,None]; wl[s]+=k_; wh[s]+=k_**3
for n,R_ in c.get('rowfit',{}).items(): # 長い髪：向きだけで絵を選び、髪の無い所は近くの髪の色で続ける
    s=np.where(pq==names.index(n))[0]
    if n=='head':
        zm=np.load(S+'y4/mesh.npz'); hs_=zm['lab'][cKDTree(zm['Q']*1.72).query(Pq[s],workers=4)[1]]==0
        if yaw: # 横の絵で髪がかかっている所は、肌の形でも髪にする
            import yl; q3=(Pq[s]-piv)@RY(-yaw).T+piv; n3=(Nq[s]@RY(-yaw).T)[:,0]; h3=cv2.morphologyEx(yl.hair(3)[1].astype(np.uint8),cv2.MORPH_CLOSE,np.ones((11,11)))
            for _,pp_ in c.get('skip',{}).get('head',[]): cv2.fillPoly(h3,[np.array(pp_,np.int32)],1)
            hs_|=(at(h3.astype(np.float32),proj(q3,3)[0],cv2.INTER_LINEAR)>.5)&(n3>.35)
        s=s[hs_]
    Q=Pq[s]; Nn=Nq[s]; A1=np.zeros((len(s),3)); A2=np.zeros((len(s),3)); w1_=np.zeros(len(s)); w2_=np.zeros(len(s)); yv=np.arange(2400)
    from scipy.ndimage import gaussian_filter1d as g1
    for v,pr in R_.items():
        import yl; Q=Pq[s]; Nn=Nq[s]
        if n=='head' and v in(1,3): Q=(Q-piv)@RY(-yaw).T+piv; Nn=Nn@RY(-yaw).T
        p=proj(Q,v)[0]; nd=[Nn[:,2],-Nn[:,0],-Nn[:,2],Nn[:,0]][v]; hi_,hm=yl.hair(v)
        ix=cv2.distanceTransformWithLabels((~hm).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)[1]; lut=np.zeros((ix.max()+1,3),np.float32); lut[ix[hm]]=hi_[hm]; im=lut[ix]; bl=cv2.GaussianBlur(im,(0,0),2.5); im=np.where(hm[...,None],im,bl); lo_=cv2.GaussianBlur(im,(0,0),9)
        w=(np.maximum(nd+.2,0)/1.2)**2.5*pr; l_=at(lo_,p); h_=at(im,p)-l_; A1+=l_*(w**1.3)[:,None]; w1_+=w**1.3; A2+=h_*(w**5)[:,None]; w2_+=w**5
    if n=='head': # 頭の髪：ふつうに届いた所はそのまま、届かない所だけこの色
        k_=.02+.98*(1-ss(.03,.25,wl[s])); f1=(k_/np.maximum(w1_,1e-9))[:,None]*np.maximum(.2,0); Lo[s]+=A1*f1; wl[s]+=w1_*f1[:,0]; g_=1-ss(.03,.25,wl[s]-w1_*f1[:,0]); Hn=np.where(wh[s]>1e-30,1,0)[:,None]*Hi[s]/np.maximum(wh[s],1e-30)[:,None]; H2=A2/np.maximum(w2_,1e-30)[:,None]; Hi[s]=Hn*(1-g_[:,None])+H2*g_[:,None]; wh[s]=1
    else: Lo[s]=A1; wl[s]=w1_; Hi[s]=A2; wh[s]=w2_
good=wl>.012
if 'hairdark' in c: # 髪の内側に写りこんだ首の肌色は使わない
    hd_=c['hairdark']; c0_=Lo/np.maximum(wl,1e-9)[:,None]; h_=(pq==names.index('hair'))&(2400-Pq[:,1]/u>hd_[0])&(np.abs(Pq[:,0]-(TWP['px'] if TWP else 0))/u<hd_[1])&(c0_[:,2]>c0_[:,0]*.8); good&=~h_; print('髪の内側',h_.sum())
print('絵の色が届いた割合 %.3f'%good.mean(),{n:round(float(good[pq==i].mean()),3) for i,n in enumerate(names) if (pq==i).any()}); col=Lo/np.maximum(wl,1e-9)[:,None]+Hi/np.maximum(wh,1e-30)[:,None]
LMK=np.load(D+f'klm_{k}.npy') if 'head' in names and not c.get('nohead') and not c.get('headmesh') else None
for i in range(len(names)): # 届かない所は、同じ部位の近くの色
    s=pq==i; a=np.where(s&good)[0]; q=np.where(s&~good)[0]
    if names[i] in c.get('flat',{}): col[s]=c['flat'][names[i]]; continue
    mq=[]
    if names[i]=='head' and len(q) and not c.get('noblink'): # 唇のすき間は、絵の口の線の色
        pp=proj(twist(Pq[q]) if TWP else Pq[q],0)[0]; ly=np.interp(pp[:,0],LMK[[78,13,308],0],LMK[[78,13,308],1]); mo=(np.abs(pp[:,1]-ly)<9)&(pp[:,0]>LMK[78,0]-4)&(pp[:,0]<LMK[308,0]+4)&(Pq[q][:,2]>Pq[np.where(s)[0]][:,2].max()-.06); y_=int((LMK[13,1]+LMK[14,1])/2); ml=IM[0][y_-1:y_+2,int(LMK[78,0])+8:int(LMK[308,0])-8,:3].reshape(-1,3); mq=q[mo]; mcol=np.percentile(ml,25,axis=0) if len(ml) else np.array([30,25,70.])
    if names[i]=='core' and c.get('nored') and len(a): ca_=col[a]; a=a[~(((ca_[:,2]>ca_[:,0]*1.05)&(ca_[:,2]>70))|(ca_.min(1)>95))]
    if len(q) and len(a): nn_=150000 if names[i]=='head' else 9000; a=a if len(a)<nn_ else np.random.default_rng(3).choice(a,nn_,False); fo_=(lambda e:np.c_[np.abs(e[:,0]-TWP['px']),e[:,1:]]) if TWP and names[i]=='head' else (lambda e:e); dd,ix=cKDTree(fo_(Pq[a])).query(fo_(Pq[q]),k=16,workers=4); w=1/(dd+(.002 if names[i]=='head' else .008))**2; w/=w.sum(1,keepdims=True); col[q]=(col[a][ix]*w[...,None]).sum(1)*(1. if names[i]=='head' else c.get('shadow',.95 if 'autolegs' in c else .8))
    if names[i] in c.get('fillc',{}) and len(q): col[q]=c['fillc'][names[i]]
    if len(mq): col[mq]=mcol
    if names[i]=='head' and 'scalp' in c: # 髪にかくれる頭の地は、髪の暗い色
        q_=c['scalp']; yp_=2400-Pq[s][:,1]/u; zp_=Pq[s][:,2]/u+C[1]; xp_=np.abs(Pq[s][:,0]-(TWP['px'] if TWP else 0))/u; b_=np.maximum.reduce([1-ss(q_['top']-4,q_['top']+4,yp_),(1-ss(q_['back'][0]-14,q_['back'][0]-4,zp_))*(1-ss(q_['back'][1]-10,q_['back'][1]+4,yp_)),ss(q_['side'][0]-4,q_['side'][0]+4,xp_)*(1-ss(q_['side'][1]-6,q_['side'][1],yp_))])[:,None]; col[s]=col[s]*(1-b_)+np.array(q_['c'],float)*b_
if 'collar' in c: # えりの内がわに回った、フードの青緑を紺へ
    q_=c['collar']; b_=(pq==names.index('core'))&(np.abs(Pq[:,0]/u-q_['x'][0])<q_['x'][1])&(np.abs(2400-Pq[:,1]/u-q_['y'][0])<q_['y'][1])&(Pq[:,2]>-.02)&(col[:,1]>col[:,2]*1.7)&(col[:,1]>70); col[b_]=np.array(q_['c'],float)
    r_=ss(560,600,2400-Pq[:,1]/u)*(1-ss(800,850,2400-Pq[:,1]/u))*(pq==names.index('core'))*(1-ss(.25,.5,np.abs(Nq[:,2])))*ss(1.0,1.35,col[:,2]/np.maximum(col[:,0],8)); col=col*(1-r_[:,None])+np.array(q_['c'],float)*r_[:,None] # わきの下へのびた、肩ひもの赤
if 'neckshade' in c: # 首のうしろの髪は影に
    q_=c['neckshade']; X_,Z_,Yp=Pq[:,0]/u,Pq[:,2]/u,2400-Pq[:,1]/u; t_=ss(q_['y'][0],q_['y'][0]+40,Yp)*(1-ss(q_['y'][1]-20,q_['y'][1],Yp))*ss(q_['x'][0]-30,q_['x'][0]+20,X_)*(1-ss(q_['x'][1]-20,q_['x'][1]+30,X_))*(1-ss(q_['z'][1]-30,q_['z'][1]+20,Z_))*ss(-.25,.25,Nq[:,2])*np.isin(pq,[names.index(e) for e in('hair','head')]); col*=(1-t_*(1-q_['k']))[:,None]
img=np.zeros((RES,RES,3),np.float32); img[m]=np.where(good[:,None],col,[255,0,255]).clip(0,255) if 'dbg' in sys.argv else col.clip(0,255); fill=m.copy()
dd,ix=cv2.distanceTransformWithLabels((~fill).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); lut=np.zeros((ix.max()+1,3),np.float32); lut[ix[fill]]=img[fill]; img=lut[ix]
if 'post' in c: img=c['post'](img)
cv2.imwrite(D+f'col_{k}.png',img.clip(0,255).astype(np.uint8)); print('焼けた %.0f秒'%(time.time()-t0))
