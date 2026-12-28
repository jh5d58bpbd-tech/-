# ユキの髪：分け目から頭に沿って流れ、設定画の四方向の輪郭（yh.py の数字）を通る毛束と、細い毛
from ko import *; import re; from scipy.interpolate import CubicSpline; from scipy.spatial import cKDTree
h=np.load('yuki_head.npz'); R,k,T0=h['R'],float(h['k']),h['T']; V,f=h['v'],h['f']; N=vnorm(V,f); can=lambda P:(P-T0)@R/k
u=1.72/2400; rg=np.random.default_rng(11); src=open(__import__('os').environ['YUKI_KATA']).read(); ns={'dict':dict}; exec('\n'.join(l.strip() if not l.startswith('      z0') else l.strip() for l in re.search(r"    A=dict.*?(?=    def locks)",src,re.S).group(0).split('\n') if not l.strip().startswith('#')).replace("(1120,-335)],\nz0","(1120,-335)],z0"),ns)
A,B,C,Dr,Dl=[ns[a] for a in('A','B','C','Dr','Dl')]
tab=lambda t,y: np.interp(y,[a for a,_ in t],[b for _,b in t])
from scipy.ndimage import gaussian_filter1d
YY=np.arange(40,1200,4.)
def smooth(t): 
    v=tab(t,YY); lo=YY<t[0][0]; v[lo]=t[0][1]; return gaussian_filter1d(v,6,mode='nearest')
TB={n:{a:smooth(t[a]) for a in('x0','x1','z0','z1')} for n,t in dict(A=A,B=B,C=C,R=Dr,L=Dl).items()}
def target(n,y,an,r):
    g=lambda a: np.interp(y,YY,TB[n][a]); x0,x1,z0,z1=g('x0'),g('x1'),g('z0'),g('z1'); return ((x0+x1)/2+np.cos(an)*r*(x1-x0)/2)*u,((z0+z1)/2+np.sin(an)*r*(z1-z0)/2)*u
# 頭皮
P=can(V); c0=np.array([0,.035,-.05]); d=P-c0; az=np.degrees(np.arctan2(d[:,0],d[:,2])); el=np.degrees(np.arctan2(d[:,1],np.hypot(d[:,0],d[:,2])))
line=np.interp(np.abs(az),[0,20,42,58,72,84,96,115,180],[37,36,29,14,-8,-22,-14,-52,-50]); sc=(el>line)&(h['ear']<.1); sv=np.where(sc)[0]; sharp=can(V[sc]); print('頭皮の点',len(sv),'てっぺん',P[:,1].max())
_e=(h['ear']<.3)|(P[:,0]<0); hd=cKDTree(V[_e]); Vh,Nh=V[_e],N[_e] # 右耳は髪の下、左耳は出す
z=np.load(D+'low_00.npz'); nm=[str(a) for a in z['names']]; bm=np.isin(z['part'],[nm.index(a) for a in('core','pack','armR','armL')]); kz=np.load(S+'f1/katachi.npz'); Vb=np.vstack([kz[a+'_v'][::3] for a in('body','hood','collar')]+[z['P'][z['part']==nm.index('pack')]]).astype(float); Nb=np.vstack([vnorm(kz[a+'_v'].astype(float),kz[a+'_f'])[::3] for a in('body','hood','collar')]+[z['N'][z['part']==nm.index('pack')]]); bd=cKDTree(Vb) # 新しい上着の上を通す
def push(p,off,tree,VV,NN):
    dd,i=tree.query(p); s=((p-VV[i])*NN[i]).sum(1); g=np.where((dd<.05)&(s<off),off-s,0); return p+NN[i]*g[:,None]
# 根もとを均等に選ぶ
fc=f[sc[f].all(1)]; ar=np.linalg.norm(np.cross(V[fc[:,1]]-V[fc[:,0]],V[fc[:,2]]-V[fc[:,0]]),axis=1); 
def roots(n):
    t=fc[rg.choice(len(fc),n,p=ar/ar.sum())]; a=np.sort(rg.uniform(0,1,(n,2)),1); b=np.stack([a[:,0],a[:,1]-a[:,0],1-a[:,1]],1); return (V[t]*b[...,None]).sum(1)
def spread(n):
    Q=roots(n*25); o=[0]; dm=np.linalg.norm(Q-Q[0],axis=1)
    for _ in range(n-1): i=dm.argmax(); o.append(i); dm=np.minimum(dm,np.linalg.norm(Q-Q[i],axis=1))
    return Q[o]
XP=lambda zc: np.interp(zc,[-.11,-.03,.03],[.006,.019,.022]) # 分け目（ほぼ中央）
G=spread(420); ns_=len(G); cg=can(G); dg=cg-c0; ag=np.degrees(np.arctan2(dg[:,0]-.012,dg[:,2])); eg=np.degrees(np.arctan2(dg[:,1],np.hypot(dg[:,0],dg[:,2]))); jit=lambda c: rg.normal(0,1,len(c))*np.interp(c[:,2],[-.10,-.05],[.030,.0005]); side=np.where(cg[:,0]+jit(cg)>XP(cg[:,2]),1,-1)
grp=np.full(ns_,'A'); fr=np.abs(ag); front=(fr<92)&(eg<80)&((fr<74)|(eg>8))&(cg[:,2]>-.045)
grp[front&(side<0)]='B'; grp[front&(side>0)]='C'; lowr=(fr>=74)&(fr<128)&(eg<6); 
print({a:(grp==a).sum() for a in'ABCRL'})
an=np.zeros(ns_); r=np.zeros(ns_); lay=np.clip((eg+20)/100,0,1)
for i in range(ns_):
    q=(1-fr[i]/74)*np.clip((eg[i]-15)/50,0,1) # 1 に近いほど顔のきわ
    if grp[i]=='B': an[i]=np.interp(rg.uniform(0,1)*.35+.65*(1-fr[i]/74),[0,1],[3.6,.55]); r[i]=rg.uniform(.55,1)
    elif grp[i]=='C': an[i]=np.interp(rg.uniform(0,1)*.35+.65*(1-fr[i]/74),[0,1],[-.5,2.5]); r[i]=rg.uniform(.5,1)
    elif grp[i]=='A': w=R@np.array([dg[i,0],0,dg[i,2]]); an[i]=np.arctan2(w[2]+.03,w[0])+rg.normal(0,.25); r[i]=np.clip(.35+.65*lay[i]+rg.normal(0,.1),.15,1)
    else: an[i]=rg.uniform(0,6.28); r[i]=rg.uniform(.3,.9)
B.update(x1=[(60,8),(100,-20),(150,-56),(200,-86),(245,-90)]+B['x1'][1:],z1=[(90,70),(170,78),(230,88)]+B['z1'][1:],z0=[(90,0),(170,-20)]+B['z0'][1:]); C.update(x0=[(60,14),(100,38),(150,68),(200,92),(260,96)]+C['x0'][1:],z1=[(90,70),(200,70),(260,86)]+C['z1'][1:],z0=[(90,0),(200,0)]+C['z0'][1:])
TB.update({n:{a:smooth(t[a]) for a in('x0','x1','z0','z1')} for n,t in dict(B=B,C=C).items()})
yend={'A':(800,1165),'B':(560,860),'C':(560,860),'R':(335,385),'L':(335,385)}; ye=np.array([rg.uniform(*yend[a]) for a in grp])
# 流れを進める
ds=.004; Mx=290; path=np.zeros((ns_,Mx,3)); p=G.copy(); path[:,0]=p; 
bc_=np.isin(grp,['B','C']); wb=np.interp(cg[:,2],[-.115,-.045],[.12,1.]); away=(R@np.stack([side*wb,np.where(bc_,-.5,0),np.where(bc_,.05,-.05-.55*np.clip((fr-70)/60,0,1))],0)).T; wl=np.clip((25-eg)/30,0,1)[:,None]; dr=N[cKDTree(V).query(G)[1]]*(.75-.6*wl)+away*(.6-.45*wl)+np.array([0,-1.,-.25])*.8*wl; dr/=np.linalg.norm(dr,axis=1,keepdims=True)
off=np.where(np.isin(grp,['B','C']),.003+.003*lay,.004+.013*lay**1.5); Lt=np.zeros(ns_); alive=np.ones(ns_,bool); endi=np.full(ns_,Mx-1)
for s in range(1,Mx):
    y=(1.72-p[:,1])/u; tx,tz=np.zeros(ns_),np.zeros(ns_)
    for a in'ABCRL': m=grp==a; tx[m],tz[m]=target(a,np.maximum(y[m]+7,45),an[m],r[m])
    e=np.stack([tx-p[:,0],np.zeros(ns_),tz-p[:,2]],1); k_=np.where(np.isin(grp,['B','C']),np.clip((y-45)/75,0,1),np.clip((y-90)/150,0,1))[:,None]; g=.25+.75*k_; des=e*(8+30*k_)*g+np.array([0,-1.,0])*(.55+.45*k_)+away*(.65*(1-min(s/22,1))); des/=np.linalg.norm(des,axis=1,keepdims=True)
    dr=dr*.72+des*.28; dr/=np.linalg.norm(dr,axis=1,keepdims=True); q=p+dr*ds; q=push(q,np.minimum(off,.002+s*.0012),hd,Vh,Nh)
    rl=np.isin(grp,['R','L'])
    if s>45: q=np.where(rl[:,None],q,push(q,.004,bd,Vb,Nb))
    v=q-p; v/=np.linalg.norm(v,axis=1,keepdims=True)+1e-9; dr=v; p=np.where(alive[:,None],p+v*ds,p); path[:,s]=p; y=(1.72-p[:,1])/u; die=alive&(y>ye); endi[die]=s; alive&=~die
print('長さ m',[(a,(endi[grp==a]*ds).mean().round(2)) for a in'ABCRL'],'最後まで届かない',alive.sum())
J=36; Gd=np.zeros((ns_,J,3))
for i in range(ns_):
    c=gaussian_filter1d(path[i,:endi[i]+1],3.,axis=0,mode='nearest'); c[0]=path[i,0]; c=gaussian_filter1d(c,1.2,axis=0,mode='nearest'); t=np.linspace(0,1,J)**1.12*(len(c)-1); Gd[i]=np.stack([np.interp(t,np.arange(len(c)),c[:,j]) for j in range(3)],1)
# 毛先のゆるい波
t=np.linspace(0,1,J); 
for i in range(ns_):
    a=np.array([1,.1,.5])*rg.normal(0,1,3); Gd[i]+=a*(.034*np.clip((t-.40)/.60,0,1)**1.5*np.sin(t*rg.uniform(5,8)+rg.uniform(0,6.28)))[:,None]*(1 if grp[i] in'AB' else .6)
# 前髪：設定画の正面の線（絵の画素）をなぞる束。額の面から少し浮かせ、胸の束へつなぐ
from scipy.ndimage import distance_transform_edt
u_=u*.5; fb,_,zb=raster(np.stack([(V[:,0]+.2)/u_,(1.72-V[:,1])/u_],1),V[:,2],f,int(.4/u_),int(.36/u_)); far=fb<0; ii=distance_transform_edt(far,return_distances=False,return_indices=True); zm=gaussian_filter(zb[tuple(ii)].astype(float),4) if (gaussian_filter:=__import__('scipy.ndimage',fromlist=['x']).gaussian_filter) else 0
def fringe(inn,out,T,n,sg,yr):
    o=[]; 
    for j in range(n):
        v=(j+rg.uniform(.1,.9))/n; v=v**.9; lyr=rg.uniform(0,1); y0=np.interp(v,[0,1],[62,42]); ys=y0+(rg.uniform(*yr)-y0)*np.linspace(0,1,400)**1.6; e=lambda t: np.interp(ys,[a for a,_ in t],[b for _,b in t]); xt0,xt1=np.interp(ys,YY,TB[T]['x0'])+1000,np.interp(ys,YY,TB[T]['x1'])+1000; (xi_,xo_)=(xt1,xt0) if sg<0 else (xt0,xt1)
        w=np.clip((ys-230)/130,0,1); w=w*w*(3-2*w); X_=lambda v: (e(inn)*(1-w)+xi_*w)*(1-v)+(e(out)*(1-w)+xo_*w)*v
        r0=np.clip((ys-y0)/70,0,1); x=(X_(v)*r0+(1010+sg*0)*(1-r0)) if v>.5 else X_(v)*np.clip(r0*3,0,1)+1010*(1-np.clip(r0*3,0,1)); xm=(x-1000)*u; ym=1.72-ys*u; zz=zm[(ys*2).astype(int).clip(0,zm.shape[0]-1),((xm+.2)/u_).astype(int).clip(0,zm.shape[1]-1)]+.0045+.009*(v*.5+lyr*.5)*np.clip((ys-y0)/25,0,1)
        z0,z1=np.interp(ys,YY,TB[T]['z0'])*u,np.interp(ys,YY,TB[T]['z1'])*u; w2=np.clip((ys-190)/140,0,1); w2=w2*w2*(3-2*w2); zt=z1+(z0-z1)*(v*.55+lyr*.3); zz=zz*(1-w2)+np.maximum(zt,np.where(ys<330,zz-.02,-9))*w2
        c=np.stack([xm,ym,zz],1); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; t_=np.linspace(0,1,J)**1.12*L_[-1]; c=np.stack([np.interp(t_,L_,gaussian_filter1d(c[:,k],5,mode='nearest')) for k in range(3)],1)
        t0=np.linspace(0,1,J); c+=(np.array([1,0,.5])*rg.normal(0,1,3))*(.020*np.clip((t0-.38)/.62,0,1)**1.3*np.sin(t0*rg.uniform(5,9)+rg.uniform(0,6.28)))[:,None]; o.append(c)
    return np.array(o)
FR=fringe([(60,1006),(95,984),(135,957),(172,932),(205,912),(240,901),(300,903),(360,915)],[(20,1000),(40,950),(85,905),(140,872),(200,856),(260,850),(360,838)],'B',40,-1,(520,850))
FL=fringe([(60,1012),(95,1031),(125,1050),(155,1077),(185,1098),(220,1107),(290,1106),(360,1096)],[(20,1018),(38,1062),(80,1103),(130,1118),(190,1118),(250,1114),(310,1112),(380,1110)],'C',34,1,(520,850))
Gf=np.concatenate([FR,FL]); _k=np.exp(-np.linspace(0,1,J)/.07)[None,:,None]; _i=hd.query(Gf[:,0])[1]; Gf=Gf+((Vh[_i]+Nh[_i]*.001)-Gf[:,0])[:,None]*_k; 
def nape(n,sg):
    e_=(h['ear']<.05)&(np.sign(P[:,0])==sg)&(np.abs(az)>98)&(np.abs(az)<172)&(el>-46)&(el<4); vi=np.where(e_)[0]; o=[]
    for j in rg.choice(vi,n):
        q0=V[j]; nn=N[j]; ll=rg.uniform(0,1); yb=rg.uniform(.80,1.12) if sg<0 else rg.uniform(.98,1.30); ys=np.linspace(q0[1],yb,260); py=(1.72-ys)/u; an_=rg.uniform(0,6.28); r_=rg.uniform(.2,.85)
        tx,tz=target('A',py,np.full(260,an_),np.full(260,r_)); w=np.clip((q0[1]-ys-(.07 if sg>0 else 0))/(.28 if sg>0 else .15),0,1); w=w*w*(3-2*w); lx=q0[0]+nn[0]*.010*np.clip((q0[1]-ys)/.03,0,1); lz=q0[2]-.012*np.clip((q0[1]-ys)/.05,0,1)-ll*.012*np.clip((q0[1]-ys)/.05,0,1)
        c=np.stack([lx*(1-w)+tx*w,ys,lz*(1-w)+tz*w],1); c=push(c,.004+.006*ll,hd,Vh,Nh); c=push(c,.004+.010*ll,bd,Vb,Nb); c=gaussian_filter1d(c,7,axis=0,mode='nearest'); c[0]=q0
        L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; t_=np.linspace(0,1,J)**1.12*L_[-1]; o.append(np.stack([np.interp(t_,L_,c[:,k]) for k in range(3)],1))
    return np.array(o)
NL,NR=nape(80,1),nape(70,-1); Gd=np.concatenate([Gd,NL,NR]); G=np.vstack([G,NL[:,0],NR[:,0]]); grp=np.r_[grp,['L']*150]; side=np.r_[side,np.ones(80,int),-np.ones(70,int)]; nG0=len(Gd)-150
nG=len(Gd); Gd=np.concatenate([Gd,Gf]); grp=np.r_[grp,['B']*len(FR),['C']*len(FL)]; ns_=len(Gd); side=np.r_[side,-np.ones(len(FR),int),np.ones(len(FL),int)]
# 大きな房にまとめる：近い束どうしを寄せ、房ごとに曲げる
from scipy.cluster.vq import kmeans2
tq=np.linspace(0,1,J); 
for a_n,Kc,t0_,pull in(('B',9,.30,.80),('C',7,.30,.80),('A',26,.34,.72),('L',20,.40,.45)):
    ix=np.where(grp==a_n)[0]; mid=Gd[ix][:,[J//2,J*3//4]].reshape(len(ix),-1); _,lb=kmeans2(mid,Kc,seed=5,minit='++')
    for c_ in range(Kc):
        m_=ix[lb==c_]
        if not len(m_): continue
        w_=np.clip((tq-t0_)/(.40),0,1); w_=(w_*w_*(3-2*w_)*pull)[:,None]; cen=Gd[m_].mean(0); am=np.array([1,0,.45])*rg.choice([-1,1])*rg.uniform(.5,1)*(.036 if a_n!='A' else .055); wv_=(am*(np.clip((tq-.36)/.64,0,1)**1.1*np.sin(tq*rg.uniform(7,11)+rg.uniform(0,6.28)))[:,None])
        Gd[m_]=Gd[m_]*(1-w_)+cen*w_+wv_+np.array([0,0,1])*rg.uniform(-.010,.010)*np.clip((tq-.3)/.3,0,1)[:,None]
# 左耳（見る人の右）を出す：前の毛は耳の手前へ寄せ、後ろの毛は耳のうしろを通す
def mimi(H,g_,lf,n):
    sm=lambda x: (lambda t: t*t*(3-2*t))(np.clip(x,0,1))
    for it in range(n):
        x_=H[...,0]/u+1000; y_=(1.72-H[...,1])/u; wy=sm((y_-112)/48)*sm((290-y_)/48); D_=np.zeros_like(H); a_m=lf&(g_=='C'); b_m=lf&((g_=='A')|(g_=='L'))
        in_=np.interp(y_,[100,125,155,185,220,300],[1045,1062,1081,1101,1112,1112]); ou=np.interp(y_,[100,150,300],[1150,1131,1137]); t_=np.clip((x_-(in_-34))/(1172-(in_-34)),0,1); X2=np.where(x_>in_-34,in_+(ou-in_)*t_,x_+34*np.clip((x_-(in_-68))/34,0,1)); D_[a_m,:,0]=((X2-x_)*u*wy)[a_m]
        c_=sm((x_-1085)/30)*sm((1230-x_)/40); D_[b_m,:,2]=(np.minimum(-.004-H[...,2],0)*wy*c_)[b_m]; D_[b_m,:,0]=(np.clip(1168-x_,0,30)*u*wy*c_)[b_m]
        H=H+gaussian_filter1d(D_,1.6,axis=1,mode='nearest')
    return H
Gd=mimi(Gd,grp,side>0,2)
np.savez('fusa.npz',G=Gd,grp=grp,side=side) # ゲーム用の房
# 細い毛：根もとは頭皮に散り、すぐ束の中へ集まる
nh=int(next((a[2:] for a in __import__('sys').argv if a[:2]=='n='),14000)); Q=roots(nh); cq=can(Q); sq=np.where(cq[:,0]+jit(cq)*.6>XP(cq[:,2]),1,-1); own=np.zeros(nh,int)
for sg in(1,-1): m=sq==sg; gi=np.where(side[:nG]==sg)[0]; dd,j=cKDTree(G[gi]).query(Q[m],k=3); w=1/(dd+.004)**2; w/=w.sum(1,keepdims=True); ch=(w.cumsum(1)>rg.uniform(0,1,(m.sum(),1))).argmax(1); own[m]=gi[j[np.arange(m.sum()),ch]]
nf=95; of=np.repeat(np.r_[np.arange(nG0,nG),np.arange(nG,ns_)],nf); Q=np.vstack([Q,Gd[of,0]+rg.normal(0,1,(len(of),3))*[.0010,.0018,.0030]]); own=np.r_[own,of]; nh=len(Q)
fly=rg.uniform(0,1,nh)<.05; ln=np.where(fly,rg.uniform(.75,1.06,nh),1-np.abs(rg.normal(0,.13,nh))).clip(.45,1.06); H=np.zeros((nh,J,3)); tt=np.linspace(0,1,J)[None]*ln[:,None]
gc=Gd[own]; ti=(tt*(J-1)); i0=np.floor(ti).astype(int).clip(0,J-2); fr_=(ti-i0)[...,None]; a_=np.arange(nh)[:,None]; H=gc[a_,i0]*(1-fr_)+gc[a_,i0+1]*fr_
tg=np.gradient(H,axis=1); tg/=np.linalg.norm(tg,axis=2,keepdims=True)+1e-9; ref=np.zeros_like(tg); ref[...,2]=1; b1=np.cross(tg,ref); b1/=np.linalg.norm(b1,axis=2,keepdims=True)+1e-9; b2=np.cross(tg,b1)
ph=rg.uniform(0,6.28,nh); rr=np.sqrt(rg.uniform(0,1,nh)); size=np.array([{'A':1.,'B':.8,'C':.68,'R':.8,'L':.8}[a] for a in grp])[own]; rad=(.0040+.0078*np.clip(tt/.35,0,1)*(1-.93*np.clip((tt-.33)/.67,0,1)**.9))*size[:,None]
ox=rad*rr[:,None]*np.cos(ph)[:,None]*1.35; oy=rad*rr[:,None]*np.sin(ph)[:,None]*.62
fa=np.where(fly,1.,.16)[:,None]*np.clip(tt/.6,0,1)**1.5; w1=rg.uniform(4,11,(nh,1)); f1,f2=rg.uniform(0,6.28,(2,nh,1)); ox=ox+fa*.027*np.sin(tt*w1+f1); oy=oy+fa*.019*np.sin(tt*w1*1.2+f2)
base=(Q-gc[:,0])[:,None]*np.exp(-tt/.045)[...,None]; H=H+base+(b1*ox[...,None]+b2*oy[...,None])*(1-np.exp(-tt/.05))[...,None]
H=mimi(H,grp[own],side[own]>0,1)
HH=H.reshape(-1,3); lim=np.minimum(.0012+.05*tt,.004).ravel(); e=(tt<.62).ravel(); HH[e]=push(HH[e],lim[e],hd,Vh,Nh); e=((tt>.3)&~np.zeros(nh,bool)[:,None]).ravel(); HH[e]=push(HH[e],.002,bd,Vb,Nb); H=HH.reshape(nh,J,3); isf=own>=nG0; H[~isf,0]=(Q-N[cKDTree(V).query(Q)[1]]*.001)[~isf]
# 色：根もとは銀白、毛先へ向かって桃と藤色。束ごとに少しずつ違える
hx=lambda s: ((np.array([int(s[i:i+2],16) for i in(0,2,4)])/255+.055)/1.055)**2.4
cw,cp,cl,cb=hx('f7f5fa'),hx('f3c3d6'),hx('cdb9ea'),hx('c3e2ee'); mixv=rg.uniform(0,1,ns_)[own][:,None]; g=np.clip((tt-.30)/.7,0,1)**1.25*(.35+.75*rg.uniform(0,1,ns_)[own][:,None]); g=g.clip(0,.85)[...,None]; tip=np.where((mixv<.5)[...,None],cp,np.where((mixv<.86)[...,None],cl,cb)); col=cw*(1-g)+tip*g; col*=rg.uniform(.74,1.05,ns_)[own][:,None,None]*rg.uniform(.9,1.04,(nh,1,1))*np.clip(.72+.28*tt/.05,0,1)[...,None]
wd=np.where(fly,.00011,.00021)[:,None]*(1-.75*np.clip((tt/ln[:,None]-.55)/.45,0,1)**1.5)
np.savez('kami.npz',H=H.astype(np.float32),col=col.astype(np.float32),w=wd.astype(np.float32)); print('毛',nh,'点',H.size//3)
