import sys,time; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/y3')
from lib import *; from scipy.spatial import cKDTree; t0=time.time()
RES=int(sys.argv[1]); z=np.load(S+'y3/mesh.npz'); O,Q,N,C,F,lab=[z[k] for k in ['O','Q','N','C','F','lab']]; ao=np.load(S+'y3/ao.npy')
P0,N0,UV0,FF0=load(); T1=cv2.imread(S+'in8/tex1.jpeg').astype(np.float32); ss=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
l=np.load(S+'y3/low.npz'); src,FL,uv=l['src'],l['F'],l['uv']
fb,bc,_=raster(uv*RES,np.zeros(len(uv)),FL,RES,RES); m=fb>=0; f=FL[fb[m]]; b=bc[m][:,:,None]; Oq=(O[src][f]*b).sum(1); Qq=(Q[src][f]*b).sum(1); Nl=(N[src][f]*b).sum(1); Nl/=np.linalg.norm(Nl,axis=1,keepdims=True); print('texels',m.sum(),time.time()-t0)
# 元の細かい面から近い所を探す
rng=np.random.default_rng(1); k=5; r=rng.dirichlet([1,1,1],(k,)); PP=[];TU=[]
for i in range(k): PP.append((P0[FF0]*r[i][None,:,None]).sum(1)); TU.append((UV0[FF0]*r[i][None,:,None]).sum(1))
PP.append(P0); TU.append(UV0); PP=np.vstack(PP); TU=np.vstack(TU); base=sample(T1,TU); d,ix=cKDTree(PP).query(Oq,k=3,workers=4); w=1/(d+1e-5); w/=w.sum(1,keepdims=True); base=(base[ix]*w[...,None]).sum(1)
used=np.unique(F); d,ix=cKDTree(O[used]).query(Oq,k=4,workers=4); ix=used[ix]; w=1/(d+2e-4)**2; w/=w.sum(1,keepdims=True); Nh=(N[ix]*w[...,None]).sum(1); Nh/=np.linalg.norm(Nh,axis=1,keepdims=True)+1e-9; A=(ao[ix]*w).sum(1); LW=np.stack([((lab[ix]==v)*w).sum(1) for v in range(7)],1); lb=LW.argmax(1); print('near',time.time()-t0)
HAIR,SKIN,BODY,ARMR,ARML,LEGR,LEGL=range(7)
fx,fy,fz,FM=faceframe(Oq); ox,oy,oz,_=faceframe(O); _,_,zf=raster(np.stack([ox,oy],1),oz,F,1000,1000); gi=np.clip(np.stack([fx,fy],1).astype(int),0,999); fvis=fz>zf[gi[:,1],gi[:,0]]-.004
lx=np.interp(fy,[60,130,200,320,440,470],[650,572,500,400,290,270]); rx_=np.interp(fy,[60,130,260,400,470],[655,712,800,843,850]); fh=fvis&(fy<470)&(fy>-20)&(fx>250)&(fx<860); H1=np.clip(np.maximum(lx-fx,fx-rx_)/10+.5,0,1); H1[fy<60]=1
LW[fh]=0; LW[fh,HAIR]=H1[fh]; LW[fh,SKIN]=1-H1[fh]; out_=(fy<455)&((fx<lx)|(fx>rx_)|(fy<60))&~((fy>455)&(fx>850)&(LW[:,SKIN]>.5)); LW[out_,HAIR]+=LW[out_,SKIN]; LW[out_,SKIN]=0; jw=fvis&jaw(fx,fy); LW[jw]=0; LW[jw,SKIN]=1; lb=LW.argmax(1); x,y,zq=Qq.T; lum=base.mean(1)
refs={n:cv2.imread(S+'tripo-yuki/'+f).astype(np.float32) for n,f in dict(front='yuki-1-front.png',back='yuki-3-back.png',side='yuki-4-left.png').items()}
def at(im,px,py):
    k=im.shape[2] if im.ndim==3 else 0; o=[]
    for i in range(0,len(px),30000): o.append(cv2.remap(im,px[i:i+30000].astype(np.float32).reshape(-1,1),py[i:i+30000].astype(np.float32).reshape(-1,1),cv2.INTER_CUBIC).reshape((-1,k) if k else (-1,)))
    return np.concatenate(o)
mean=lambda n,x0,x1,y0,y1:np.median(refs[n][y0:y1,x0:x1].reshape(-1,3),0)
violet=mean('back',455,500,870,960)*1.12; navy=mean('side',330,390,420,520); teal=mean('back',380,440,700,740); boot=mean('side',420,440,1400,1420)*1.1; skin=np.array([150,178,232.]); orange=np.array([62,92,222.]); print('violet',violet,'navy',navy,'teal',teal,'boot',boot)
# 1 下地
col=base.copy(); hi=lambda c,g:c[None]*(1+(np.clip(lum/np.median(lum[g]),.6,1.5)[:,None]-1)*.55)
g=lb==HAIR; tip=ss(.86,.60,y)*ss(.10,-.12,x)
silver=np.array([238,232,230.]); pink=np.array([226,196,240.]); cyan=np.array([246,232,196.]); strand=np.clip(lum/200,.72,1.12)
hc=silver*(1-tip[:,None]*.55)+pink*tip[:,None]*.55; bk=ss(-.02,-.14,zq)*ss(.95,.7,y); hc=hc*(1-.38*bk[:,None])+cyan*.38*bk[:,None]; col[g]=(hc*(.35+.65*strand)[:,None])[g]
leg=(lb>=LEGR); isleg=leg&(y>.172); col[isleg]=hi(violet,isleg)[isleg]; ib=leg&(y<=.172); col[ib]=hi(boot,ib)[ib]*np.clip(1-.0*y,0,1)[ib][:,None]
bd=(lb>=BODY)&(lb<=ARML); warm=np.clip((base[:,2]-base[:,0])/60,0,1); col[bd]=(navy*(np.clip(lum/95,.55,1.18)[:,None])*.65+np.minimum(base,150)*.35)[bd]; hw=(lb==BODY)*ss(.775,.815,y+ss(.02,-.06,zq)*.02-.01); hw=hw[:,None]; col=col*(1-hw)+teal*np.clip(lum/95,.6,1.4)[:,None]*1.1*hw; un=(lb==BODY)&(y<.501); col[un]=violet*.8
hand=((lb==ARMR)|(lb==ARML))&(y<.482); col[hand]=(skin*(.8+.2*np.clip(A*1.6,0,1))[:,None])[hand]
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
    c,L,R=ext(vs,axis,min(ym),max(ym)); co=Qq[:,axis]; a=np.interp(y,c,L); b_=np.interp(y,c,R); u=(co-a)/(b_-a); u=1-u if flip else u; o=np.argsort(ym); Y=np.interp(y,np.array(ym)[o],np.array(ry)[o]); X0=np.interp(Y,ry,rl); X1=np.interp(Y,ry,rr); u=np.clip(u,edge,1-edge); s=np.where(sel)[0]; q=np.zeros_like(col); q[s]=at(refs[name],(X0+(X1-X0)*u)[s],Y[s]); lay(sel,q,w)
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
u=np.clip((x-cx)/.155,-1,1); Y=np.interp(y,[.592,.70,.785],[640,520,412]); X=422-np.abs(u)*98; q=np.zeros_like(col); s=np.where(pmask)[0]; q[s]=at(refs['back'],X[s],Y[s]); lay(pmask,hi(navy,pmask)*.9,np.full(len(x),.9)); lay(pmask,q,ss(.2,.62,-nz))
u=(zq+.21)/.125; X=542-np.clip(u,0,1)*125; Y=np.interp(y,[.592,.785],[645,412]); q[s]=at(refs['side'],X[s],Y[s]); lay(pmask,q,ss(.45,.75,np.abs(nx)))
ct=(lb==BODY)&(y<.605)&(y>.501)&(zq<.03); wb=ss(.0,.5,-nz)
u=np.clip((x-.0)/.115,-1,1); X=422+u*135*np.interp(y,[.48,.6],[1.04,.88]); Y=np.interp(y,[.495,.60],[782,655]); s=np.where(ct)[0]; q[s]=at(refs['back'],np.where(X>555,2*422-X,X)[s],Y[s]); lay(ct,q,wb)
print('strips',time.time()-t0)
# 3 正面の投影
fm=np.load(S+'y3/frontmap.npy').astype(np.float32); W,H,s_=1000,1420,1340; p0,z0=view(P0,0,W*2,H*2,s_*2); _,_,zb=raster(p0,z0,FF0,W*2,H*2); pq,zz=view(Oq,0,W,H,s_); gx=np.clip((pq*2).astype(int),0,[W*2-1,H*2-1]); vis=ss(-.012,-.004,zz-cv2.erode(zb,np.ones((3,3)))[gx[:,1],gx[:,0]]*0-zb[gx[:,1],gx[:,0]])
ph=np.arctan2(.122,.243); fnz=-nx*np.sin(ph)+nz*np.cos(ph)  # 元の向きでの前向き
# 首から上は戻し回転がちがうので元の法線をひく
n0=cKDTree(P0).query(Oq,workers=4)[1]; fnz=N0[n0][:,2]
wf=vis*np.where(leg,ss(.5,.85,fnz),ss(.22,.55,fnz)); RX=at(fm[...,0],pq[:,0],pq[:,1]); RY=at(fm[...,1],pq[:,0],pq[:,1]); c=at(refs['front'],RX,RY); al=(np.abs(refs['front']-236).max(2)>18).astype(np.uint8); al=cv2.erode(al,np.ones((7,7))).astype(np.float32); wf*=ss(.6,1,at(al,RX,RY))
sat=(c.max(1)-c.min(1))/(c.max(1)+1); chair=(c.min(1)>120)&(sat<.38); cskin=(c[:,2]>c[:,0]*1.35)&(c[:,2]>130)&(c[:,1]>90)
okh=(lb==HAIR)&chair; okb=bd&~hand&~(chair&(sat<.22)); okhand=hand&cskin; okl=leg&~chair
wf*=np.where(lb==HAIR,okh*.6,np.where(hand,okhand,np.where(leg,okl,okb))); wf*=lb!=SKIN
bm=np.zeros((RES,RES),np.float32); bm[m]=wf; mk=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5); wf=(cv2.GaussianBlur(bm,(0,0),1.5)/(mk+1e-5))[m]; lay(np.ones(len(x),bool),c,wf)
# 4 脚の帯。ひざ裏から側面へ回る橙の帯と、縫い目
for v,yk in [(LEGR,.322),(LEGL,.322)]:
    s=(lb==v); e=ss(.55,.15,fnz); band=ss(.0125,.0105,np.abs(y-yk)); lay(s,np.tile(orange,(len(x),1))*(.86+.14*np.clip(A,0,1))[:,None],band*e); lay(s,col*.62,ss(.0025,.0012,np.abs(np.abs(y-yk)-.0128))*e*.8); lay(s,col*.7,ss(.002,.001,np.abs(y-yk+.03))*.7); lay(s,np.tile(orange*.85,(len(x),1)),ss(.003,.002,np.abs(y-.176))*.8)
# 5 肌と顔
a_,b__,c_=np.radians([-18,-14,-4]); Ry=np.array([[np.cos(a_),0,-np.sin(a_)],[0,1,0],[np.sin(a_),0,np.cos(a_)]]); Rx=np.array([[1,0,0],[0,np.cos(b__),-np.sin(b__)],[0,np.sin(b__),np.cos(b__)]]); Rz=np.array([[np.cos(c_),-np.sin(c_),0],[np.sin(c_),np.cos(c_),0],[0,0,1]]); M=Rz@Rx@Ry
q=(Oq-np.array([.034,.905,.09]))@M.T; nn=N0[n0]@M.T; px,py=(q[:,0]*7.5+.5)*2048,(.5-q[:,1]*7.5)*2048
fl=cv2.imread(S+'y3/face_layer.png',-1).astype(np.float32); al=fl[...,3:]/255; pm=np.dstack([fl[...,:3]*al,al]); fc=at(pm,px,py); fa=np.clip(fc[:,3:],0,1)*ss(.0,.25,nn[:,2])[:,None]; sk=skin*(1-.10*ss(.86,.875,Oq[:,1])[:,None]*0-(.16*ss(.875,.855,Oq[:,1]))[:,None]); sk=sk*(1-fa)+fc[:,:3]*ss(.0,.25,nn[:,2])[:,None]
ws=ss(.42,.58,LW[:,SKIN]); col=col*(1-ws[:,None])+sk*ws[:,None]
# 6 顔は、設定画の正面を、立体の目・鼻・口・あごの位置へ合わせて写す
from scipy.interpolate import RBFInterpolator
PR=[(403,452,232,568),(310,430,165,570),(478,475,310,588),(697,452,520,485),(622,475,447,528),(790,415,592,447),(705,340,480,385),(380,338,245,455),(548,590,395,640),(515,630,375,685),(581,630,425,668),(549,740,428,742),(470,736,345,765),(630,732,500,712),(562,945,445,870),(290,725,195,690),(834,725,650,700),(270,600,145,610),(854,600,662,600),(652,60,393,168),(572,130,362,235),(500,200,325,305),(400,320,258,405),(290,440,170,520),(712,130,450,235),(800,260,535,340),(843,400,615,450)]
PR=np.array(PR,float); rb=RBFInterpolator(PR[:,:2],PR[:,2:],kernel='thin_plate_spline',smoothing=60.); hs=Oq[:,1]>.80; qs=np.zeros((len(x),2)); near=hs&(fx>120)&(fx<1000)&(fy>-60)&(fy<1080); qs[near]=rb(np.stack([fx,fy],1)[near]); c2=at(refs['front'],440+qs[:,0]*.24,80+qs[:,1]*.24)
print('resid',np.abs(rb(PR[:,:2])-PR[:,2:]).max(0)); hs=near
poly=np.array([(393,178),(340,300),(262,412),(190,508),(150,580),(165,650),(205,720),(290,800),(380,850),(445,862),(520,840),(600,770),(638,690),(652,600),(630,505),(596,432),(520,330),(445,240)],np.int32); pmk=np.zeros((1000,1000),np.uint8); cv2.fillPoly(pmk,[poly],1); pmk=cv2.GaussianBlur(pmk.astype(np.float32),(0,0),17); inF=at(pmk,qs[:,0],qs[:,1])*hs; vis=fvis.astype(float); fnz=(N0[n0]@M.T)[:,2]; fr_=np.stack([440+qs[:,0]*.24,80+qs[:,1]*.24],1)
ck=(LW[:,SKIN]>.5)&(vis>.8)&(inF>.95)&(fnz>.6)&(c2[:,2]>200)&(c2.min(1)>110); sk2=np.median(c2[ck],0); print('skin',sk2,ck.sum()); ws=ss(.35,.6,LW[:,SKIN])
yo=Oq[:,1]; base2=sk2*(.66+.30*ss(.845,.90,yo))[:,None]; col=col*(1-ws[:,None])+base2*ws[:,None]
wv=vis*ss(.12,.42,fnz)*ss(.35,.8,inF)*ws; bm=np.zeros((RES,RES),np.float32); bm[m]=wv; mk=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5); wv=np.minimum(wv,(cv2.GaussianBlur(bm,(0,0),1.5)/(mk+1e-5))[m]); col=col*(1-wv[:,None])+c2*wv[:,None]
# 襟とフードの平たい青は、設定画のフードの青緑へ
hood=np.median(refs['front'][315:345,640:690].reshape(-1,3),0); print('hood',hood); lm=col.mean(1); fb_=(lb==BODY)&(yo>.79)&(col[:,0]>col[:,2]*1.5)&(col[:,0]>120); tgt=hood*np.clip(lm/np.median(lm[fb_]),.55,1.25)[:,None]*(.62+.38*np.clip(A,0,1))[:,None]*.85; wq=(ss(.80,.835,yo)*ss(60,100,col[:,0]-col[:,2]))[:,None]*(lb==BODY)[:,None]; bm[:]=0; bm[m]=wq[:,0]; wq=(cv2.GaussianBlur(bm,(0,0),5)/(cv2.GaussianBlur(m.astype(np.float32),(0,0),5)+1e-5))[m][:,None]*(lb==BODY)[:,None]; col=col*(1-wq)+tgt*wq
# 髪も、見えている所は設定画の束をそのまま
hr=(LW[:,HAIR]>.5)&(yo>.80); s2=(c2.max(1)-c2.min(1))/(c2.max(1)+1); wh=hr*vis*ss(.15,.5,fnz)*(1-ss(.05,.3,inF))*ss(120,165,c2.min(1))*(1-ss(.30,.42,s2))*hs*ss(.6,1,at(al2:=cv2.erode((np.abs(refs['front']-236).max(2)>18).astype(np.uint8),np.ones((9,9))).astype(np.float32),fr_[:,0],fr_[:,1])); bm[:]=0; bm[m]=wh; wh=np.minimum(wh,(cv2.GaussianBlur(bm,(0,0),2)/(cv2.GaussianBlur(m.astype(np.float32),(0,0),2)+1e-5))[m]); col=col*(1-wh[:,None])+c2*wh[:,None]
sk_=(LW[:,HAIR]>.4)&(LW[:,SKIN]<.5)&(col[:,2]-col[:,0]>26)&(col[:,1]-col[:,0]>4); bm[:]=0; bm[m]=sk_; w9=np.clip((cv2.GaussianBlur(cv2.dilate(bm,np.ones((7,7))),(0,0),2))[m],0,1)*(LW[:,HAIR]>.4)*(LW[:,SKIN]<.5); col=col*(1-w9[:,None])+hc*.93*w9[:,None]
np.savez(S+'y3/tex.npz',m=m,col=col.astype(np.float32),Nh=Nh,Nl=Nl,A=A,LW=LW,hand=hand,fb=fb,x=x,y=y,z=zq); print('done',time.time()-t0)
def fill(img,m,it=10):
    out=np.zeros(m.shape+(img.shape[1],),np.float32); out[m]=img; k=m.astype(np.float32)
    for _ in range(it):
        kb=cv2.blur(k,(3,3)); o=cv2.blur(out*k[...,None],(3,3)); o=o.reshape(out.shape); e=(k==0)&(kb>0); out[e]=o[e]/kb[e][:,None]; k[e]=1
    lo=cv2.resize(cv2.GaussianBlur(out*k[...,None],(0,0),24)/(cv2.GaussianBlur(k,(0,0),24)[...,None]+1e-4),m.shape[::-1]).reshape(out.shape); out[k==0]=lo[k==0]; return out
tex=fill(np.clip(col,0,255),m); cv2.imwrite(S+'y3/col.png',tex.astype(np.uint8)); g1=near&(lb==SKIN)&fvis; json.dump([[float(v) for v in np.median(Qq[g1&(np.hypot(fx-a,fy-b)<16)],0)*1.72] for a,b in((403,452),(697,452),(478,475),(310,440))],open(S+'y3/eyes.json','w'))
# 法線。表示側とおなじ、面ごとの uv の向きから作る
p=Q[src][FL]; u_=uv[FL]*[1,-1]; e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; d1,d2=u_[:,1]-u_[:,0],u_[:,2]-u_[:,0]; det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1]; det=np.where(np.abs(det)<1e-14,1e-14,det); T_=(e1*d2[:,1:]-e2*d1[:,1:])/det[:,None]; B_=(e2*d1[:,:1]-e1*d2[:,:1])/det[:,None]; T_=T_[fb[m]]; B_=B_[fb[m]]
nrm=lambda a:a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-12); T_=nrm(T_-Nl*(T_*Nl).sum(1)[:,None]); B_=nrm(B_-Nl*(B_*Nl).sum(1)[:,None]); tn=np.stack([(Nh*T_).sum(1),(Nh*B_).sum(1),(Nh*Nl).sum(1).clip(.2)],1); tn=nrm(tn); tn[lb==SKIN]=nrm(tn[lb==SKIN]*[.6,.6,1])
nt=fill(tn,m); nt/=np.linalg.norm(nt,axis=2,keepdims=True)+1e-9; cv2.imwrite(S+'y3/nrm.png',((nt[...,::-1]*.5+.5)*255).round().astype(np.uint8))
rgh=np.select([lb==HAIR,(lb==SKIN)|hand,isleg,ib],[.42,.62,.40,.30],.58); ora=(col[:,2]>col[:,0]*1.6)&~hand&(lb!=SKIN); rgh=np.where(ora,.36,rgh); mat=np.select([lb==HAIR,(lb==SKIN)|hand],[1.,.5],0.)
o=fill(np.stack([mat,rgh,np.clip(A,0,1)],1)*255,m); cv2.imwrite(S+'y3/orm.png',o.astype(np.uint8)); print('all',time.time()-t0)
