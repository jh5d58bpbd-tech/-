import sys,time; sys.path[:0]=['/tmp/claude-0/s/068880560709/scratchpad/y3','/tmp/claude-0/s/068880560709/scratchpad/y4']
from lib import *; from scipy.spatial import cKDTree; t0=time.time()
RES=int(sys.argv[1]); z=np.load(S+'y4/mesh.npz'); O,Q,N,C,F,lab,pr=[z[k] for k in ['O','Q','N','C','F','lab','pr']]; ao=np.load(S+'y4/ao.npy')
P0,N0,UV0,FF0=load(); T1=cv2.imread(S+'in8/tex1.jpeg').astype(np.float32); ss=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
l=np.load(S+'y4/low.npz'); src,FL,uv=l['src'],l['F'],l['uv']
fb,bc,_=raster(uv*RES,np.zeros(len(uv)),FL,RES,RES); m=fb>=0; f=FL[fb[m]]; b=bc[m][:,:,None]; Oq=(O[src][f]*b).sum(1); Qq=(Q[src][f]*b).sum(1); Nl=(N[src][f]*b).sum(1); Nl/=np.linalg.norm(Nl,axis=1,keepdims=True); print('texels',m.sum(),time.time()-t0)
# 元の細かい面から近い所を探す
rng=np.random.default_rng(1); k=5; r=rng.dirichlet([1,1,1],(k,)); PP=[];TU=[]
for i in range(k): PP.append((P0[FF0]*r[i][None,:,None]).sum(1)); TU.append((UV0[FF0]*r[i][None,:,None]).sum(1))
PP.append(P0); TU.append(UV0); PP=np.vstack(PP); TU=np.vstack(TU); base=sample(T1,TU); d,ix=cKDTree(PP).query(Oq,k=3,workers=4); w=1/(d+1e-5); w/=w.sum(1,keepdims=True); base=(base[ix]*w[...,None]).sum(1)
used=np.unique(F); d,ix=cKDTree(O[used]).query(Oq,k=4,workers=4); ix=used[ix]; w=1/(d+2e-4)**2; w/=w.sum(1,keepdims=True); Nh=(N[ix]*w[...,None]).sum(1); Nh/=np.linalg.norm(Nh,axis=1,keepdims=True)+1e-9; A=(ao[ix]*w).sum(1); LW=np.stack([((lab[ix]==v)*w).sum(1) for v in range(7)],1); lb=LW.argmax(1); print('near',time.time()-t0)
HAIR,SKIN,BODY,ARMR,ARML,LEGR,LEGL=range(7)
fx,fy,fz,FM=faceframe(Oq); ox,oy,oz,_=faceframe(O); _,_,zf=raster(np.stack([ox,oy],1),oz,F,1000,1000); gi=np.clip(np.stack([fx,fy],1).astype(int),0,999); fvis=fz>zf[gi[:,1],gi[:,0]]-.004
e0=np.unique(np.sort(np.vstack([F[:,:2],F[:,1:],F[:,[2,0]]]),1),axis=0); dg=np.bincount(e0.ravel(),minlength=len(pr))[:,None]+1.
for _ in range(7): pr=(pr+np.stack([np.bincount(e0[:,0],pr[e0[:,1],k],len(pr))+np.bincount(e0[:,1],pr[e0[:,0],k],len(pr)) for k in range(3)],1))/dg
pt=(pr[src][f]*b).sum(1); up=(Oq[:,1]>.60)&(LW[:,3:].sum(1)<.3); LW[up]=0; LW[up,:3]=pt[up]; lb=LW.argmax(1); x,y,zq=Qq.T; lum=base.mean(1)
refs={n:cv2.imread(S+f'y4/ref_{n}.png',-1).astype(np.float32) for n in ('front','back','side','right')}; alf=refs['front'][...,3]/255; refs={n:v[...,:3] for n,v in refs.items()}
def at(im,px,py):
    k=im.shape[2] if im.ndim==3 else 0; o=[]
    for i in range(0,len(px),30000): o.append(cv2.remap(im,px[i:i+30000].astype(np.float32).reshape(-1,1),py[i:i+30000].astype(np.float32).reshape(-1,1),cv2.INTER_CUBIC).reshape((-1,k) if k else (-1,)))
    return np.concatenate(o)
atr=lambda n,px,py:at(refs[n],px*2+.5,py*2+.5)
mean=lambda n,x0,x1,y0,y1:np.median(refs[n][y0*2:y1*2,x0*2:x1*2].reshape(-1,3),0)
violet=mean('back',455,500,870,960)*1.12; navy=mean('side',330,390,420,520); teal=mean('back',380,440,700,740); boot=mean('side',420,440,1400,1420)*1.1; skin=np.array([150,178,232.]); orange=np.array([62,92,222.]); hoodc=np.array([112,90,40.]); print('hood',hoodc); print('violet',violet,'navy',navy,'teal',teal,'boot',boot)
# 1 下地
col=base.copy(); hi=lambda c,g:c[None]*(1+(np.clip(lum/np.median(lum[g]),.6,1.5)[:,None]-1)*.55)
g=lb==HAIR; tip=ss(.86,.60,y)*ss(.10,-.12,x)
silver=np.array([238,232,230.]); pink=np.array([226,196,240.]); cyan=np.array([246,232,196.]); strand=np.clip(lum/200,.72,1.12)
hc=silver*(1-tip[:,None]*.55)+pink*tip[:,None]*.55; bk=ss(-.02,-.14,zq)*ss(.95,.7,y); hc=hc*(1-.38*bk[:,None])+cyan*.38*bk[:,None]; col[g]=(hc*(.35+.65*strand)[:,None])[g]
leg=(lb>=LEGR); isleg=leg&(y>.172); col[isleg]=(violet*(np.clip(1+(lum/np.median(lum[isleg])-1)*.2,.9,1.06)*(.72+.28*ss(.2,.8,A)))[:,None])[isleg]; ib=leg&(y<=.172); col[ib]=hi(boot,ib)[ib]*np.clip(1-.0*y,0,1)[ib][:,None]
bd=(lb>=BODY)&(lb<=ARML); warm=np.clip((base[:,2]-base[:,0])/60,0,1); col[bd]=(navy*(np.clip(lum/95,.55,1.0)[:,None])*.75+np.minimum(base,85)*.25)[bd]; hw=(lb==BODY)*ss(.775,.815,y+ss(.02,-.06,zq)*.02-.01); hw=hw[:,None]; col=col*(1-hw)+hoodc*(np.clip(lum/95,.8,1.1)*(.30+.70*ss(.15,.8,A)))[:,None]*1.05*hw; un=(lb==BODY)&(y<.501); col[un]=violet*.8
hand=((lb==ARMR)|(lb==ARML))&(y<.482); col[hand]=(skin*(.62+.38*ss(.15,.75,A))[:,None]**np.array([1.4,1.2,.9]))[hand]
cuffp=((lb==ARMR)|(lb==ARML))&~hand&(y<.55)&(base[:,2]>base[:,0]*1.25); col[cuffp]=(orange*np.clip(lum/110,.5,1.1)[:,None])[cuffp]
# 2 部位ごとの帯
def ext(sel,axis,lo,hi_,n=40):
    v=Q[sel]; e=np.linspace(lo,hi_,n+1); c=(e[1:]+e[:-1])/2; L=[];R=[]
    for i in range(n):
        q=v[(v[:,1]>=e[i]-.004)&(v[:,1]<=e[i+1]+.004)][:,axis]; L.append(np.percentile(q,1) if len(q)>5 else np.nan); R.append(np.percentile(q,99) if len(q)>5 else np.nan)
    L,R=np.array(L),np.array(R); ok=~np.isnan(L); s=lambda a:cv2.GaussianBlur(np.interp(c,c[ok],a[ok]).astype(np.float32)[:,None],(1,5),1)[:,0]; return c,s(L),s(R)
def lay(sel,c,w):
    global col; w=np.clip(w,0,1)[:,None]; col=np.where(sel[:,None],col*(1-w)+c*w,col)
def strip(sel,vs,axis,flip,ym,name,ry,rl,rr,w,edge=.06):
    c,L,R=ext(vs,axis,min(ym),max(ym)); co=Qq[:,axis]; a=np.interp(y,c,L); b_=np.interp(y,c,R); u=(co-a)/(b_-a); u=1-u if flip else u; o=np.argsort(ym); Y=np.interp(y,np.array(ym)[o],np.array(ry)[o]); X0=np.interp(Y,ry,rl); X1=np.interp(Y,ry,rr); u=np.clip(u,edge,1-edge); s=np.where(sel)[0]; q=np.zeros_like(col); q[s]=atr(name,(X0+(X1-X0)*u)[s],Y[s]); lay(sel,q,w)
nx,ny,nz=Nh.T; yv=Q[:,1]
for v,sg in [(ARML,1),(ARMR,-1)]:
    s=(lb==v)&~hand&(y>.475); w=ss(-.15,.35,nx*sg)
    strip(s,(lab==v),2,True,[.785,.70,.62,.565,.52,.475],'side',[335,440,560,650,715,790],[318,310,312,287,270,262],[388,398,402,382,360,326],w)
for v,sg in [(LEGL,1),(LEGR,-1)]:
    s=(lb==v)&(y<=.172); vs=(lab==v)
    strip(s,vs,2,True,[.175,.135,.10,.06,.03,.0],'side',[1245,1300,1345,1395,1430,1455],[370,364,352,285,236,238],[424,430,440,450,452,455],ss(-.05,.45,np.abs(nx)),.02)
    strip(s,vs,0,sg>0,[.175,.135,.10,.06,.03,.0],'back',[1248,1300,1345,1395,1430,1447],[442,435,428,426,424,420],[500,500,500,500,499,497],ss(.25,.7,-nz),.05)
pk=(yv>.592)&(yv<.80)&(lab==BODY); coatz=-.082; pmask=(lb==BODY)&(zq<-.088)&(y>.585)&(y<.785)
pv=(lab==BODY)&(Q[:,2]<-.088)&(yv>.585)&(yv<.785); cx=-.03
u=np.clip((x-cx)/.135,-1,1); Y=np.interp(y,[.592,.70,.785],[640,520,412]); X=422-np.abs(u)*98; q=np.zeros_like(col); s=np.where(pmask)[0]; q[s]=atr('back',X[s],Y[s]); lay(pmask,hi(navy,pmask)*.9,np.full(len(x),.9)); lay(pmask,q,ss(.2,.62,-nz))
u=(zq+.1765)/.091; X=542-np.clip(u,0,1)*125; Y=np.interp(y,[.592,.785],[645,412]); q[s]=atr('side',X[s],Y[s]); lay(pmask,q,ss(.45,.75,np.abs(nx)))
ct=(lb==BODY)&(y<.605)&(y>.501)&(zq<.03); wb=ss(.0,.5,-nz)
u=np.clip((x-.0)/.115,-1,1); X=422+u*135*np.interp(y,[.48,.6],[1.04,.88]); Y=np.interp(y,[.495,.60],[782,655]); s=np.where(ct)[0]; q[s]=atr('back',np.where(X>555,2*422-X,X)[s],Y[s]); lay(ct,q,wb)
print('strips',time.time()-t0)
# 3 正面の投影
fm=np.load(S+'y3/frontmap.npy').astype(np.float32); W,H,s_=1000,1420,1340; f0=np.isfinite(fm).all(2)&(fm[...,0]>1); f1=f0.astype(np.float32); fm=np.where(f0[...,None],fm,0); fm=cv2.GaussianBlur(fm*f1[...,None],(0,0),9)/(cv2.GaussianBlur(f1,(0,0),9)[...,None]+1e-4); p0,z0=view(P0,0,W*2,H*2,s_*2); _,_,zb=raster(p0,z0,FF0,W*2,H*2); pq,zz=view(Oq,0,W,H,s_); gx=np.clip((pq*2).astype(int),0,[W*2-1,H*2-1]); vis=ss(-.012,-.004,zz-cv2.erode(zb,np.ones((3,3)))[gx[:,1],gx[:,0]]*0-zb[gx[:,1],gx[:,0]])
ph=np.arctan2(.122,.243); fnz=-nx*np.sin(ph)+nz*np.cos(ph)  # 元の向きでの前向き
# 首から上は戻し回転がちがうので元の法線をひく
n0=cKDTree(P0).query(Oq,workers=4)[1]; fnz=N0[n0][:,2]
wf=vis*np.where(leg,ss(.5,.85,fnz),ss(.22,.55,fnz)); RX=at(fm[...,0],pq[:,0],pq[:,1]); RY=at(fm[...,1],pq[:,0],pq[:,1]); c=atr('front',RX,RY); cc_=at(cv2.imread(S+'y4/coat.png').astype(np.float32),RX*2+.5,RY*2+.5); bd_=(lb==BODY); c[bd_]=cc_[bd_]; lm_=at(cv2.GaussianBlur(cv2.imread(S+'y4/coatm.png',0).astype(np.float32)/255,(0,0),6),RX*2+.5,RY*2+.5); wf=wf*np.where(bd_,1-np.clip(lm_*1.3,0,1),1); wf*=ss(.6,1,at(alf,RX*2,RY*2))
sat=(c.max(1)-c.min(1))/(c.max(1)+1); chair=(c.min(1)>120)&(sat<.38); cskin=(c[:,2]>c[:,0]*1.35)&(c[:,2]>130)&(c[:,1]>90)
okh=(lb==HAIR)&chair; okb=bd&~hand&((lb==BODY)|~((c.min(1)>92)&(sat<.45))); okhand=hand&cskin; okl=leg&~chair
wf*=np.where(lb==HAIR,0.,np.where(hand,okhand,np.where(leg,okl,okb))); wf*=lb!=SKIN
bm=np.zeros((RES,RES),np.float32); bm[m]=wf; mk=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5); wf=(cv2.GaussianBlur(bm,(0,0),1.5)/(mk+1e-5))[m]; lay(np.ones(len(x),bool),c,wf)
# 4 脚の帯。ひざ裏から側面へ回る橙の帯と、縫い目
for v,yk in [(LEGR,.322),(LEGL,.322)]:
    s=(lb==v); e=ss(.55,.15,fnz); band=ss(.0125,.0105,np.abs(y-yk)); lay(s,np.tile(orange,(len(x),1))*(.86+.14*np.clip(A,0,1))[:,None],band*e); lay(s,col*.62,ss(.0025,.0012,np.abs(np.abs(y-yk)-.0128))*e*.8); lay(s,col*.8,ss(.0014,.0006,np.abs(y-yk+.03))*.5*e); lay(s,np.tile(orange*.85,(len(x),1)),ss(.003,.002,np.abs(y-.176))*.8)
exec(open(S+'y4/head.py').read())
# 髪に隠れて絵がなく、薄い灰色に残った胸の布を、上着の紺へ戻す
s_=(lb==BODY)&~hand&~pmask&(y>.60)&(y<.86)&(nz>-.3); lay(s_,np.tile(np.array([84,62,44.]),(len(x),1))*(.55+.6*np.clip(A,0,1))[:,None],ss(66,92,col.min(1))*ss(.15,.12,np.abs(x))*ss(.61,.68,y)*(1-ss(4,22,cv2.blur(col[:,2:3]-col[:,0:1],(1,1))[:,0]))*.85)
np.savez(S+'y4/tex.npz',m=m,col=col.astype(np.float32),Nh=Nh,Nl=Nl,A=A,LW=LW,hand=hand,fb=fb,x=x,y=y,z=zq); print('done',time.time()-t0)
def fill(img,m,it=10):
    out=np.zeros(m.shape+(img.shape[1],),np.float32); out[m]=img; k=m.astype(np.float32)
    for _ in range(it):
        kb=cv2.blur(k,(3,3)); o=cv2.blur(out*k[...,None],(3,3)); o=o.reshape(out.shape); e=(k==0)&(kb>0); out[e]=o[e]/kb[e][:,None]; k[e]=1
    lo=cv2.resize(cv2.GaussianBlur(out*k[...,None],(0,0),24)/(cv2.GaussianBlur(k,(0,0),24)[...,None]+1e-4),m.shape[::-1]).reshape(out.shape); out[k==0]=lo[k==0]; return out
tex=fill(np.clip(col,0,255),m); cv2.imwrite(S+'y4/col.png',tex.astype(np.uint8)); E4=((430,302),(568,255),(466,300),(399,300)); g1=near&(LW[:,SKIN]>.3)&hvis; sel=[g1&(np.hypot(tp[:,0]-a,tp[:,1]-b_)<7) for a,b_ in E4]; print('目の点',[v.sum() for v in sel]); json.dump([[float(v) for v in np.median(Qq[s],0)*1.72] for s in sel],open(S+'y4/eyes.json','w'))
# 法線。表示側とおなじ、面ごとの uv の向きから作る
p=Q[src][FL]; u_=uv[FL]*[1,-1]; e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; d1,d2=u_[:,1]-u_[:,0],u_[:,2]-u_[:,0]; det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; det=np.where(np.abs(det)<1e-14,1e-14,det); T_=(e1*d2[:,1:]-e2*d1[:,1:])/det[:,None]; B_=(e2*d1[:,:1]-e1*d2[:,:1])/det[:,None]; T_=T_[fb[m]]; B_=B_[fb[m]]
nrm=lambda a:a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-12); T_=nrm(T_-Nl*(T_*Nl).sum(1)[:,None]); B_=nrm(B_-Nl*(B_*Nl).sum(1)[:,None]); tn=np.stack([(Nh*T_).sum(1),(Nh*B_).sum(1),(Nh*Nl).sum(1).clip(.2)],1); tn=nrm(tn); tn[lb==SKIN]=nrm(tn[lb==SKIN]*[.6,.6,1])
nt=fill(tn,m); nt/=np.linalg.norm(nt,axis=2,keepdims=True)+1e-9; cv2.imwrite(S+'y4/nrm.png',((nt[...,::-1]*.5+.5)*255).round().astype(np.uint8))
rgh=np.select([lb==HAIR,(lb==SKIN)|hand,isleg,ib],[.42,.62,.40,.30],.58); ora=(col[:,2]>col[:,0]*1.6)&~hand&(lb!=SKIN); rgh=np.where(ora,.36,rgh); mat=np.select([lb==HAIR,(lb==SKIN)|hand],[1.,.5],0.)
o=fill(np.stack([mat,rgh,np.clip(A,0,1)],1)*255,m); cv2.imwrite(S+'y4/orm.png',o.astype(np.uint8)); print('all',time.time()-t0)
