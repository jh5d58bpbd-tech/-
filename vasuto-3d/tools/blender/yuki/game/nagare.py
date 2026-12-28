# 髪の流れ：設定画の四方向から読んだ通り道（絵の画素。x は中央が0、y は下向き、z は前）へ、頭皮の点から毛束を流す → nagare.npz
import sys,numpy as np,cv2; from scipy.spatial import cKDTree; from scipy.interpolate import PchipInterpolator as PI; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; sys.path.insert(0,S+'h5'); from ko import vnorm
U=1.72/2400; H=__import__('kubi').atama(S+'h5/yuki_head.npz'); rg=np.random.default_rng(12); px=lambda P: np.c_[P[:,0]/U,(1.72-P[:,1])/U,P[:,2]/U]
hv=px(H['v']); o,i=np.unique(np.round(H['v'],6),axis=0,return_inverse=True); hn=vnorm(o,i.ravel()[H['f']])[i.ravel()]*[1,-1,1]; tr=cKDTree(hv)
sk=cv2.imread(S+'h5/skin.png')[...,::-1]/255.; uv=(H['uv']*[1,1]); c=sk[((1-uv[:,1])*2047).astype(int).clip(0,2047),(uv[:,0]*2047).astype(int).clip(0,2047)]; scalp=((c[:,0]-c[:,2])<.10)&(hv[:,1]<262)&~(H['ear']>.3); print('頭皮の点',scalp.sum(),hv[scalp].min(0).round(),hv[scalp].max(0).round())
dh=np.full(len(hv),99.); dh[scalp]=cKDTree(hv[~scalp&(hv[:,2]>-20)]).query(hv[scalp])[0]   # 生え際からの距離
# 服（髪がめりこまないように）
B=np.load(S+'f1/iro.npz'); cv_=[];cn=[]
for n in('body','hood','pack','collar'): cv_.append(px(B[n+'_v'])); cn.append(vnorm(B[n+'_v'],B[n+'_f'])*[1,-1,1])
cv_,cn=np.vstack(cv_),np.vstack(cn); tc=cKDTree(cv_)
#     y    中心x 中心z 半幅x 半幅z（後ろ髪のかたまり）
W=dict(BK=[(250,-4,-108,172,98),(330,-35,-165,162,105),(400,-100,-262,135,75),(500,-180,-330,130,92),(600,-222,-368,142,84),(700,-285,-392,135,82),(800,-342,-400,118,85),(900,-372,-395,100,85),(1000,-385,-372,84,80),(1120,-395,-362,72,72)])
LV={k:PI(np.array(v)[:,0],np.array(v)[:,1:],extrapolate=True) for k,v in W.items()}; Y0={'BK':250}
# 前髪と横髪：内がわ（顔のきわ）と外がわの通り道
GD=dict(FR=([(8,58,140),(-12,100,158),(-42,150,146),(-76,186,122),(-99,225,98),(-112,262,84),(-116,310,86),(-108,400,112),(-92,480,142),(-122,600,172),(-150,720,186),(-172,860,192)],
            [(14,12,40),(-50,14,40),(-108,55,48),(-143,110,45),(-160,180,38),(-166,260,34),(-168,340,45),(-172,430,85),(-190,540,120),(-212,680,145),(-222,800,160),(-205,900,170)]),
        FL=([(10,58,140),(42,108,160),(78,154,146),(94,190,126),(98,240,118),(98,295,112),(90,370,130),(66,455,172),(24,580,200),(34,700,218),(92,810,226)],
            [(18,12,40),(62,22,54),(88,62,72),(96,112,86),(98,160,86),(97,212,88),(108,290,88),(114,380,98),(106,455,150),(104,560,186),(98,690,212),(116,790,222)]))
def rs(P,n):
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return PI(d,P)(np.linspace(0,d[-1],n))
def farthest(P,n):
    s=[int(rg.integers(len(P)))]; d=np.linalg.norm(P-P[s[0]],axis=1)
    for _ in range(n-1): j=int(d.argmax()); s.append(j); d=np.minimum(d,np.linalg.norm(P-P[j],axis=1))
    return np.array(s)
G=[];grp=[];lay=[]; M=25; CV=[]
def finish(P,off,near_y):
    L=len(P); u=np.linspace(0,1,L); q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
    d,j=tr.query(P[0]); P[0]=hv[j]+hn[j]*1. if P[0,1]<120 else P[0]
    for it in range(5):
        d,j=tr.query(P); sg=((P-hv[j])*hn[j]).sum(1); up=1-.55*np.clip(-hn[j][:,1],0,1); o_=off*up*np.clip(q/55,0,1)+3; m=(P[:,1]<near_y)&(d<90); P[m]+=hn[j][m]*np.clip(o_-sg,0,70)[m][:,None]
        d,j=tc.query(P); sg=((P-cv_[j])*cn[j]).sum(1); c_=10+off*.25; m=(P[:,1]>310)&(d<60)&(sg<c_); P[m]+=cn[j][m]*np.clip(c_-sg,0,60)[m][:,None]
        for _ in range(4): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; tt=np.linspace(0,1,M); h_=min(340.,s[-1]*.45); qq=np.interp(tt,[0,11/24,1],[0,h_,s[-1]]); qq=np.convolve(np.r_[qq[0],qq,qq[-1]],[.25,.5,.25],'valid'); return np.stack([np.interp(qq,s,P[:,d]) for d in range(3)],1)
ix=np.where(scalp)[0]; X=hv[ix]; az=np.degrees(np.arctan2(X[:,0]+3,X[:,2]+10)); fr=(az>-100)&(az<0)&(dh[ix]<40); fl=(az>=0)&(az<82)&(dh[ix]<28)
# 後ろ髪
sel=np.where(~fr&~fl)[0]; nb=int(sys.argv[1]) if len(sys.argv)>1 else 130; R=X[sel][farthest(X[sel],nb)]
a=np.clip(R[:,0]/108+rg.normal(0,.09,nb),-1.05,1.05); b=np.clip((R[:,1]-125)/112+rg.normal(0,.18,nb),-1,.95); l=np.maximum(np.hypot(a,b),1); a/=l; b/=l
nc=11; cc=np.c_[a,b][farthest(np.c_[a,b],nc)]; lb=cKDTree(cc).query(np.c_[a,b])[1]; cl_y=rg.uniform(1090,1310,nc); cx_=np.where(rg.random(nc)<.30,1,-1.25)*rg.uniform(60,140,nc); cz_=np.where(rg.random(nc)<.35,.8,-1)*rg.uniform(50,130,nc); ph=rg.uniform(0,6,nc); lf_=rg.uniform(.6,1.25,nc)
for e in range(nb):
    r=R[e]; c=lb[e]; m0=[a[lb==c].mean(),b[lb==c].mean()]; ye=cl_y[c]*(1-.05*rg.random()**2)+(0 if b[e]<.3 else -60); ys=np.linspace(250,ye,26); C=LV['BK'](ys); t=np.linspace(0,1,26); k=.95*t**1.5; A=a[e]*(1-k)+m0[0]*k; B_=b[e]*(1-k)+m0[1]*k
    P=np.c_[C[:,0]+A*C[:,2],ys,C[:,1]+B_*C[:,3]]; f_=np.clip((t-.30)/.70,0,1)**2.4; P[:,0]+=cx_[c]*f_*rg.uniform(.94,1.06)+58*np.sin(t*7.5+ph[c])*t**1.2; P[:,2]+=cz_[c]*f_*rg.uniform(.94,1.06)+46*np.cos(t*6.5+ph[c])*t**1.2; P[:,1]-=40*f_**2.2*lf_[c]
    P=P[P[:,1]>r[1]+35]; P=np.vstack([r[None],[r+(P[0]-r)*q for q in(.33,.66)],P]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; P=PI(s,P)(np.linspace(0,s[-1],64)); off=9+42*np.clip(1-(r[1]-20)/215,.04,1)*rg.uniform(.72,1.05); G.append(finish(P,off,310)); grp.append('BK'); lay.append(off)
# 耳の下から後ろへ回る髪（首をおおう）
NG=[([(-108,196,60),(-134,250,66),(-142,304,34),(-150,350,-70),(-158,425,-215)],[(-96,236,-62),(-112,290,-80),(-118,330,-120),(-112,372,-185),(-120,430,-235)],-.35,12),
    ([(120,200,34),(142,254,40),(138,306,14),(108,348,-95),(-10,425,-225)],[(98,232,-50),(98,285,-68),(82,322,-118),(40,372,-190),(-40,430,-240)],.62,14)]
for A_,Bq,am,n in NG:
    A_,Bq=rs(A_,26),rs(Bq,26)
    for e in range(n):
        w_=(e+rg.random())/n; P=A_+(Bq-A_)*w_; ye=rg.uniform(920,1200); ys=np.linspace(520,ye,18); C=LV['BK'](ys); t=np.linspace(0,1,18); a_=am+rg.normal(0,.09); b_=.82-.25*w_+rg.normal(0,.06); f_=t**3; Q=np.c_[C[:,0]+a_*C[:,2]+rg.normal(0,12)*f_+10*np.sin(t*6+e//5),ys-30*f_,C[:,1]+b_*C[:,3]+rg.normal(10,12)*f_]; P=np.vstack([P,Q]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; P=PI(s,P)(np.linspace(0,s[-1],64)); off=7+9*rg.random(); G.append(finish(P,off,330)); grp.append('NK'); lay.append(off-6)
# 横から後ろへかぶさる髪：右は耳をおおい、左は耳のうしろを通る
YG=[([(-4,14,118),(-78,40,104),(-134,104,66),(-160,178,22),(-172,248,-34),(-176,312,-104),(-184,380,-190)],[(4,10,38),(-66,22,14),(-126,80,-20),(-158,160,-62),(-170,240,-108),(-172,310,-164),(-178,380,-226)],-.86,34,13),
    ([(18,12,62),(88,34,66),(127,82,60),(145,130,38),(154,185,-14),(157,250,-52),(150,318,-84),(112,378,-150)],[(12,10,26),(74,22,4),(124,80,-26),(144,150,-62),(150,226,-96),(144,308,-134),(100,384,-200)],.55,22,9)]
for A_,Bq,am,n,o0 in YG:
    A_,Bq=rs(A_,30),rs(Bq,30); nk=7; kd=rg.normal(-22,58,(nk,2)); ky=rg.uniform(960,1210,nk)
    for e in range(n):
        w_=(e+rg.random())/n; c=min(int(w_*nk),nk-1); t=np.linspace(0,1,30); w2=w_+((c+.5)/nk-w_)*.75*t; P=A_+(Bq-A_)*w2[:,None]; ye=ky[c]*(1-.04*rg.random()**2); ys=np.linspace(470,ye,20); C=LV['BK'](ys); t=np.linspace(0,1,20); a_=am+rg.normal(0,.05); b_=.62-.9*w2[-1]+rg.normal(0,.05); f_=np.clip((t-.5)/.5,0,1)**2; Q=np.c_[C[:,0]+a_*C[:,2]*(1-.25*t)+kd[c,0]*2*f_+44*np.sin(t*7+c*1.7)*t,ys-60*f_**2,C[:,1]+b_*C[:,3]+kd[c,1]*2*f_]; P=np.vstack([P,Q]); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; P=PI(s,P)(np.linspace(0,s[-1],64)); off=(o0 if e%3==0 else o0+9)+rg.uniform(0,6); G.append(finish(P,off,330)); grp.append('YK'); lay.append(off)
for k,n in(('FR',92),('FL',64)):
    A,B_=[rs(p,64) for p in GD[k]]; sg=-1 if k=='FR' else 1; nk=5; kc=(np.arange(nk)+.5)/nk; kx=rg.normal(sg*4,44,nk); kz=rg.normal(8,16,nk); kl=rg.uniform(.80,1,nk)
    for e in range(n):
        w_=((e+rg.random())/n)**(1.25); w_=np.clip(w_,0,1); c=min(int(w_*nk),nk-1); t=np.linspace(0,1,64); ww=w_+(kc[c]-w_)*.85*np.clip((t-.35)/.65,0,1)**1.4; P=A+(B_-A)*ww[:,None]; P[:,2]+=rg.normal(0,13)*w_*np.sin(np.pi*np.clip(t*1.6,0,1)); in_=e%3==0; off=(5 if in_ else 9)+20*min(1,w_*1.5)+rg.uniform(0,3) if k=='FR' else 5+6.*(e%4)+rg.uniform(0,1.5); f_=np.clip((t-.6)/.4,0,1)**2; P[:,0]+=kx[c]*f_+26*np.sin(t*8+c*2)*np.clip(t-.12,0,1); P[:,2]+=kz[c]*f_; P=P[:int(64*kl[c]*(1-.09*rg.random()**2))]; Z_=finish(P,off,300)
        for _ in range(6): k_=np.clip((Z_[1:-1,1:2]-230)/60,0,1); Z_[1:-1]=Z_[1:-1]*(1-k_)+k_*(Z_[:-2]+2*Z_[1:-1]+Z_[2:])/4
        G.append(Z_); grp.append(k); lay.append(off)
G=np.array(G)
# 束ねる：近くを流れる帯を太い束にまとめ、先は一つの点へすぼめて、束ごとに大きく丸める
rt=np.random.default_rng(21); ga=np.array(grp); ts=np.linspace(0,1,M); TB=np.zeros(len(G),int); nT=0
def tabane(ix,n,A,dr,sp,inw,k0,s1=.10):
    global nT
    from scipy.cluster.vq import kmeans2
    X_=G[ix][:,[11,15]].reshape(len(ix),-1)*np.tile([1.,.25,1.],2); _,lb_=kmeans2(X_,n,seed=3,minit='++')
    for c in range(n):
        j=ix[lb_==c]
        if not len(j): continue
        TB[j]=nT; nT+=1; C=G[j].mean(0); T=np.diff(C,axis=0); L=np.linalg.norm(T,axis=1,keepdims=True); tm=(ts[:-1]+ts[1:])/2; q=np.clip((tm-k0)/(1-k0),0,1); a_=np.arctan2(dr[1],dr[0])+rt.normal(0,sp); sg=-.55 if rt.random()<inw else 1.; d=np.array([np.cos(a_),0,np.sin(a_)])
        u0=T[-5:].mean(0); a0=np.degrees(np.arctan2(u0@d,max(u0[1],1e-6))); go=(rt.uniform(*A) if sg>0 else -rt.uniform(*A)*.55)-a0 # 先が最後に向く角度（真下から外へ何度か）を決めて、そこまで巻く
        th=np.radians(go*q**1.5-np.sign(go)*rt.uniform(8,16)*np.sin(np.pi*np.clip(q*1.7,0,1)))[:,None]; u=T/(L+1e-9); e=d-(u@d)[:,None]*u; e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-9; T2=(u*np.cos(th)+e*np.sin(th))*L*(1+.10*q[:,None]); C2=np.vstack([C[:1],C[:1]+np.cumsum(T2,axis=0)])
        s_=1-(1-s1)*np.clip((ts-k0*.75)/(1-k0*.75),0,1)**1.25; m_=(ts>k0*.75)
        for i in j: G[i]=np.where(m_[:,None],C2+(G[i]-C)*s_[:,None],G[i])
bk=np.where(np.isin(ga,['BK','NK','YK']))[0]
# ふくらみ：設定画は頭の左右で髪が外へ張り出す（正面の輪郭から測った）
for i in bk:
    P=G[i]; y=P[:,1]; f=np.interp(y,[20,90,170,250,330,410,520],[0,.10,.24,.34,.28,.10,0]); fl_=np.interp(y,[20,90,170,230,300,370,430],[0,.12,.18,.17,.10,.03,0]); P[:,0]*=1+np.where(P[:,0]>0,fl_,f*.75)*np.clip(abs(P[:,0])/70,0,1); P[:,2]-=np.interp(y,[20,100,200,320,420],[0,10,18,12,0])*np.clip(-P[:,2]/60,0,1)
tabane(bk,12,(22,44),(-.55,-.8),.35,.55,.56,.13)
tabane(np.where(ga=='FR')[0],5,(26,46),(-.9,.35),.3,.35,.5); tabane(np.where(ga=='FL')[0],3,(14,30),(.8,.5),.2,.0,.5)
# 外の縁を、設定画の輪郭から測った数字へ高さごとに合わせる（saiten.py で測る）。内がわの縁は動かさない
from scipy.ndimage import gaussian_filter1d as g1
YY=np.arange(300,1201,20.); MX=np.interp(YY,[300,400,500,600,700,800,900,1000,1100,1200],[233,300,405,445,470,502,508,490,440,400]); MZ=np.interp(YY,[300,400,500,600,700,800,900,1000,1100,1200],[264,345,430,500,535,562,560,520,450,400])
for it in range(3):
    Pb=G[bk].reshape(-1,3); r_=[]
    for y in YY: m=abs(Pb[:,1]-y)<26; q=Pb[m] if m.sum()>20 else None; r_.append([np.nan]*4 if q is None else [np.percentile(-q[:,0],97),np.percentile(-q[:,0],6),np.percentile(-q[:,2],97),np.percentile(-q[:,2],6)])
    r_=np.array(r_); ok=~np.isnan(r_[:,0]); r_=np.stack([g1(np.interp(YY,YY[ok],r_[ok,k]),1.2) for k in range(4)],1)
    for i in bk:
        P=G[i]; y=P[:,1]; f=np.clip((y-300)/90,0,1)
        for d,o,n_,M_ in((0,0,1,MX),(2,2,3,MZ)): hi,lo,to=np.interp(y,YY,r_[:,o]),np.interp(y,YY,r_[:,n_]),np.interp(y,YY,M_); t=np.clip((-P[:,d]-lo)/np.maximum(hi-lo,40),0,1.15); P[:,d]-=(to-hi)*t*f
        for _ in range(3): P[2:-1]=(P[1:-2]+2*P[2:-1]+P[3:])/4
np.save('taba.npy',TB); w=G.copy(); w[...,0]*=U; w[...,1]=1.72-G[...,1]*U; w[...,2]*=U
CT={'YK':lambda P: LV['BK'](P[:,1].clip(250,1120)),'NK':lambda P: LV['BK'](P[:,1].clip(250,1120)),'BK':lambda P: LV['BK'](P[:,1].clip(250,1120))}
for k in('FR','FL'): CT[k]=(lambda k: (lambda P,A=[rs(p,64) for p in GD[k]]: (lambda m: np.c_[np.interp(P[:,1],m[:,1],m[:,0]),np.interp(P[:,1],m[:,1],m[:,2])-14,np.full(len(P),45.),np.full(len(P),40.)])((A[0]+A[1])/2)))(k)
# 外向き：頭の近くは頭の面、下は毛束のかたまりの中心から外へ
NN=np.zeros_like(w)
for i_,k in enumerate(grp):
    P=G[i_]; d,j=tr.query(P); a_=hn[j]*[1,-1,1]; C=CT[k](P); o_=np.c_[(P[:,0]-C[:,0])/C[:,2]*60,np.zeros(M),(P[:,2]-C[:,1])/C[:,3]*60]+np.array({'YK':(-14,0,-14),'NK':(-10,0,-10),'BK':(-18,0,-26),'FR':(-12,0,26),'FL':(10,0,30)}[k]); o_/=np.linalg.norm(o_,axis=1,keepdims=True); q=np.clip((P[:,1]-190)/150,0,1)[:,None]; q=np.where(d[:,None]>60,1,q); NN[i_]=a_*(1-q)+o_*q
    for _ in range(4): NN[i_,1:-1]=(NN[i_,:-2]+2*NN[i_,1:-1]+NN[i_,2:])/4
NN/=np.linalg.norm(NN,axis=2,keepdims=True)+1e-9; 
# 場所で決まる濃淡：毛の根もと近くの一点で決めるので、となりの帯とぶつかっても境が出ない。奥の帯ほど暗い
q_=G[:,5]/np.array([26.,60.,26.]); r_=np.random.default_rng(4); k_=r_.normal(0,1,(26,3)); p_=r_.uniform(0,6.28,26); sh=np.sin(q_@k_.T+p_).sum(1)/np.sqrt(13); sh=np.tanh(sh*.9); lr=np.zeros(len(G)); ly=np.array(lay)
for k in set(grp): m_=np.array(grp)==k; lr[m_]=ly[m_].argsort().argsort()/m_.sum()
T_=np.linspace(0,1,M)[None]; s2=np.sin(q_@(k_*3.1).T+p_*2).sum(1)/np.sqrt(13); SH=.985+.040*sh[:,None]+.045*np.tanh(s2)[:,None]-(.40*(1-lr[:,None])**1.3)*np.clip((T_-.30)/.3,0,1)
# 房（ふさ）：設定画の「幅のある一筆」。近くを流れる帯をまとめて一本の厚い束にし、先を細く巻く
rf=np.random.default_rng(31); FC=[];FN=[];FW=[];FG=[]; NP_=NN*[1,-1,1]; NR=27; tr_=np.linspace(0,1,NR)
def fusa(C,N,hw,g,end=1.,curl=0.,dr=None,k0=.68,kaeshi=0.):
    C=C.copy(); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; u_=L_/L_[-1]; q=tr_*end; C=np.stack([PI(u_,C[:,d])(q) for d in range(3)],1); N=np.stack([np.interp(q,u_,N[:,d]) for d in range(3)],1); hw=np.interp(q,u_,hw) if np.ndim(hw) else np.full(NR,float(hw))
    if curl: # 先の向きを、決めた一方向（dr）へなめらかに寄せる
        T=np.diff(C,axis=0); L=np.linalg.norm(T,axis=1,keepdims=True); tm=(tr_[1:]+tr_[:-1])/2; p=np.clip((tm-k0)/(1-k0),0,1); p=(curl*p**1.15)[:,None]; d=np.array(dr,float); d/=np.linalg.norm(d); T=T/L*(1-p)+d*p; f=np.clip((tm-.80)/.20,0,1)[:,None]**1.4; T=T/np.linalg.norm(T,axis=1,keepdims=True)+np.array([-d[0],-.10,-d[2]])*f*kaeshi; T/=np.linalg.norm(T,axis=1,keepdims=True); C=np.vstack([C[:1],C[:1]+np.cumsum(T*L,axis=0)])
    for _ in range(2): C[1:-1]=(C[:-2]+2*C[1:-1]+C[2:])/4
    s_=np.clip((tr_-.58)/.42,0,1); w=hw*(1-s_**2.4)**.85*(.55+.45*np.clip(tr_/.10,0,1))+.5; N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); FC.append(C); FN.append(N); FW.append(w); FG.append(g)
def matome(ix,n,wmax,g,cu,k0,ends):
    from scipy.cluster.vq import kmeans2
    X_=np.concatenate([G[ix][:,j]*[1,.15,1]*w_ for j,w_ in((8,.7),(13,1.),(18,1.),(22,.8))],1); _,lb_=kmeans2(X_,n,seed=5,minit='++')
    for c in range(n):
        j=ix[lb_==c]
        if len(j)<2: continue
        C=G[j].mean(0); N=NP_[j].mean(0); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; x=np.cross(T,N); x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9; sp=np.sqrt((((G[j]-C)*x).sum(2)**2).mean(0)); front=((G[j]-C)*N).sum(2).max(0); hw=np.clip(sp*1.75,wmax*.55,wmax); hw=np.convolve(np.r_[hw[0],hw[0],hw,hw[-1],hw[-1]],np.ones(5)/5,'valid'); C=C+N*np.clip(front*.75,2,16)[:,None]
        q_=rf.normal(0,.12,2); out=rf.random()<.0 # 後ろ髪は下へ、少し体のほうへ収める。二割弱だけ先を外へ軽く逃がす
        d_=np.array([(-.45 if out else .62)+q_[0],.80,(-.45 if out else .50)+q_[1]]) if g=='BK' else np.array([(.35 if g=='FR' else -.30)+q_[0],1.,q_[1]]); fusa(C,N,hw,g,rf.uniform(*ends),rf.uniform(*cu),d_,k0,rf.uniform(.7,2.) if g=='BK' else rf.uniform(.3,1.))
matome(bk,30,35,'BK',(.8,1.),.56,(.88,.97)); matome(np.where(ga=='FR')[0],5,25,'FR',(.6,.9),.55,(.88,1.)); matome(np.where(ga=='FL')[0],3,25,'FL',(.6,.9),.55,(.86,1.))
# 左の耳のまわり：前のもみあげ、耳の上を通る束、耳の後ろから首へ落ちる束（設定画の左横から）
for P,hw in(([(100,70,84),(116,105,64),(122,132,52),(121,165,46),(116,215,48),(110,275,60)],[12,17,18,15,13,8]),([(90,62,88),(103,115,76),(108,165,68),(109,225,60),(106,285,58),(101,360,82),(104,450,132),(104,560,176)],[14,17,17,20,23,20,15,9]),([(92,44,48),(114,92,40),(123,124,18),(125,152,-12),(120,205,-44),(100,275,-88),(62,340,-150),(-6,410,-220)],[16,22,24,25,27,27,25,18]),([(119,186,0),(119,232,-12),(112,282,-34),(92,328,-76),(44,378,-150),(-30,440,-235)],[10,19,22,24,24,14])):
    Q=rs(P,40); t_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.array(P,float),axis=0),axis=1))]; Z=finish(Q.copy(),13,300); d,j=tr.query(Z); n_=hn[j]*1.; far=np.clip((d-30)/40,0,1)[:,None]; n_=n_*(1-far)+np.array([.95 if P[0][0]>0 else -.95,0,-.3])*far; h_=np.interp(np.linspace(0,1,len(Z)),t_/t_[-1],hw); fusa(Z,n_,h_,'MI')
# 遊び毛：外がわの毛に沿って出て、ゆるい弓なりに離れ、先がすっと細る
rh=np.random.default_rng(23); mx_=-G[bk][:,12,0]*.8-G[bk][:,12,2]*.6; ot=bk[np.argsort(-mx_)[:46]]; fr2=np.where(np.isin(ga,['FR','FL']))[0]
for n_,i in enumerate(list(rh.choice(ot,9,False))+list(rh.choice(fr2,3,False))):
    t=np.linspace(0,1,M); C=G[i].copy(); b_=ga[i]=='BK'; k_=rh.uniform(38,92) if b_ else rh.uniform(10,20); d_=np.array([-1.,-.25,-.9]) if b_ else np.array([-.6 if ga[i]=='FR' else .6,0,.8]); th=rh.uniform(-.7,.7); d_=np.array([d_[0]*np.cos(th)-d_[2]*np.sin(th),d_[1],d_[0]*np.sin(th)+d_[2]*np.cos(th)]) if b_ else d_
    C=C+d_*(k_*np.clip((t-.25)/.75,0,1)**1.3*(1-.55*np.clip((t-.70)/.30,0,1)**1.5))[:,None]; C[:,1]-=(40*np.clip((t-.6)/.4,0,1)**2*rh.random()); q=np.linspace(.22,rh.uniform(.80,1.),M); C=np.stack([PI(t,C[:,d])(q) for d in range(3)],1); N=np.stack([np.interp(q,t,NP_[i][:,d]) for d in range(3)],1); fusa(C,N,rh.uniform(3.2,5.2),'HT')
# 右耳を髪の間から出す：耳の窓にかかる毛は、耳のうしろへ逃がす（上のへりと前のへりは少し隠れたまま）
def nige(P,r0,r1):
    r=np.hypot((P[...,2]+8)/27,(P[...,1]-268)/35); t=np.clip((r1-r)/(r1-r0),0,1); t=t*t*(3-2*t)*(P[...,0]<0); P[...,0]=P[...,0]*(1-t)+np.maximum(P[...,0],-22)*t
for i in range(len(FC)):
    if FC[i][0][0]<0 or FG[i]=='BK': nige(FC[i],1.35,1.9)
Q_=np.stack([w[...,0]/U,(1.72-w[...,1])/U,w[...,2]/U],-1); nige(Q_,1.2,1.7); w=np.stack([Q_[...,0]*U,1.72-Q_[...,1]*U,Q_[...,2]*U],-1)
for P,hw in(([(-108,150,112),(-114,214,82),(-114,268,48),(-104,314,14),(-96,350,-46),(-96,392,-116)],[9,14,16,15,12,7]),([(-104,120,96),(-112,185,64),(-113,222,34),(-112,238,14)],[10,15,13,6]),([(-84,300,-30),(-88,345,4),(-98,392,56),(-108,450,108),(-114,530,142)],[8,13,14,12,7])):
    Q=rs(P,40); t_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.array(P,float),axis=0),axis=1))]; Z=finish(Q.copy(),12,300); d,j=tr.query(Z); n_=hn[j]*1.; far=np.clip((d-30)/40,0,1)[:,None]; n_=n_*(1-far)+np.array([-.95,0,0])*far; fusa(Z,n_,np.interp(np.linspace(0,1,len(Z)),t_/t_[-1],hw),'MI')
FC,FN,FW=map(np.array,(FC,FN,FW)); print('房',FC.shape)
# 帯は房の下地にまわる：先を短くして、房の先だけが見えるようにする
cut=np.where(np.isin(ga,['FR','FL']),.80,.80)*np.random.default_rng(6).uniform(.92,1.06,len(G)); tt_=np.linspace(0,1,M)
for i in range(len(G)): w[i]=np.stack([np.interp(tt_*cut[i],tt_,w[i][:,d]) for d in range(3)],1); NN[i]=np.stack([np.interp(tt_*cut[i],tt_,NN[i][:,d]) for d in range(3)],1)
FC[...,0]*=U; FC[...,1]=1.72-FC[...,1]*U; FC[...,2]*=U; FN[...,1]*=-1
np.savez('nagare.npz',FC=FC,FN=FN,FW=FW*U,FG=np.array(FG),RK=(lr*.6+r_.random(len(lr))*.4),SH=SH,G=w,N=NN,grp=np.array(grp),lay=np.array(lay)); print(w.shape)
# 四方向に線で重ねる
r=[]
for v,(fx,c0) in enumerate([(lambda p:p[...,0]+1000,1000),(lambda p:p[...,2]+944,944),(lambda p:830-p[...,0],830),(lambda p:701-p[...,2],701)]):
    im=cv2.copyMakeBorder(cv2.imread(S+f'n9/R00_{v}.png'),60,0,600,600,cv2.BORDER_CONSTANT,value=(30,24,20)); b_=im.copy()*0+40
    for i_,k in enumerate(grp): col={'YK':(255,120,255),'NK':(120,255,120),'BK':(200,200,200),'FR':(120,160,255),'FL':(255,200,100)}[k]; q=np.stack([fx(G[i_])+600,G[i_][:,1]+60],1).astype(np.int32); cv2.polylines(im,[q],False,col,2,cv2.LINE_AA); cv2.polylines(b_,[q],False,col,3,cv2.LINE_AA)
    x0=600+c0-560; r.append(cv2.resize(im[0:1350,x0:x0+1120],(520,627)))
cv2.imwrite(S+'ev/nagare.jpg',np.hstack(r))
