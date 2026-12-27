# 犬の精霊。設定画の横（08）を主に、顔は大きい正面（08）、体の前は 01、後ろは 03
import sys,pickle; from ko import *; from scipy.ndimage import gaussian_filter,gaussian_filter1d,distance_transform_edt,map_coordinates; from skimage.measure import marching_cubes; from skimage.morphology import skeletonize; from scipy.spatial import cKDTree; import warnings; warnings.simplefilter('ignore')
k='09'; T=1.72; u=T/2400; C=[1000,920,1000,1080]; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); yg=np.arange(2400)[:,None]; xg=np.arange(2000)[None]
R=lambda n:cv2.imread(f'{D}inu_{n}.png',-1)
def put(i,sx,sy,ax,ay,bx,by): # 絵の点 a を台紙の b へ
    p=i.astype(np.float32); al=p[...,3:]/255.; p[...,:3]*=al; o=cv2.warpAffine(p,np.float32([[sx,0,bx-ax*sx],[0,sy,by-ay*sy]]),(2000,2400),flags=cv2.INTER_CUBIC); a=o[...,3:]/255.; o[...,:3]=np.where(a>.02,o[...,:3]/np.maximum(a,.02),0); return o.clip(0,255)
sd=R('side'); hs=put(sd,2.7,2.7,36,25,20,548); ref=hs
def lab(m): return cv2.cvtColor(m[...,:3].astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
def even(m,rl,k_=.8,s=110): # 灯りの色かぶり（桃・水色のふち）を、毛の色へ戻す。細かい毛並みはそのまま
    L=lab(m); a=(m[...,3]>200).astype(np.float32); w=cv2.GaussianBlur(a,(0,0),s)+1e-4; w2=cv2.GaussianBlur(a,(0,0),28)+1e-4
    for c in range(3): lo=cv2.GaussianBlur(L[...,c]*a,(0,0),28)/w2; tg=rl[c]; L[...,c]+= (tg-lo)*(k_ if c else k_*.55)
    q=cv2.cvtColor(L.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32); return np.dstack([q,m[...,3]])
L_=lab(hs); mk=(hs[...,3]>200)&(L_[...,2]<100); rl=[float(np.median(L_[...,c][mk])) for c in range(3)]; print('毛の色',rl)
fc=put(R('face'),1.75,1.75,325,372,1000,1137); fb_=put(R('front'),3.5,3.5,185,24,1000,548); bk=put(R('back'),3.42,3.42,163,26,1000,548)
# 胸の金具をまん中へ
sc=1+.5*ss(1325,1400,yg)*(1-ss(1590,1700,yg)); mx=(1000+(xg-1000)/sc+88*ss(1380,1690,yg)).astype(np.float32); my=(yg*np.ones((1,2000))).astype(np.float32); fc=cv2.remap(fc,mx,my,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT).clip(0,255)
side3=even(hs,rl,.45); dk=lambda m:(lab(m)[...,2]>112)|(lab(m)[...,0]<22)
fc=np.where((yg<1335)[...,None],even(fc,rl,.75),even(fc,rl,.45)); fb_=even(fb_,rl,.75); bk=even(bk,rl,.75)
fb_[...,3]*=(xg<1000+(292-185)*3.5)
F_=lab(fc); q_=(yg>1300)&((np.abs(F_[...,1]-rl[1])+np.abs(F_[...,2]-rl[2]))>16)&(F_[...,0]>38); q_=cv2.GaussianBlur(cv2.dilate(q_.astype(np.float32),np.ones((7,7))),(0,0),3)[...,None]*ss(1300,1340,yg)[...,None]; G_=F_.copy(); G_[...,1]=rl[1]; G_[...,2]=rl[2]; G_[...,0]=np.minimum(G_[...,0],70+(G_[...,0]-70)*.35); fc[...,:3]=fc[...,:3]*(1-q_)+cv2.cvtColor(G_.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)*q_
t=ss(1560,1680,yg)[...,None]; A0=fc[...,3:]*(1-t)+fb_[...,3:]*t; w=np.concatenate([fc[...,3:]*(1-t),fb_[...,3:]*t],2)+1e-3; v0=np.dstack([(fc[...,:3]*w[...,:1]+fb_[...,:3]*w[...,1:])/w.sum(2,keepdims=True),A0]); IM=[v0,side3[:,::-1].copy(),bk,side3]; IM[1]=np.roll(IM[1],1,1); IM=[i.clip(0,255).astype(np.uint8) for i in IM]
SX=lambda P:[((x-36)*2.7+20,(y-25)*2.7+548) for x,y in P]; MR=lambda P:[(2000-x,y) for x,y in P]
def poly(P): m=np.zeros((2400,2000),np.uint8); cv2.fillPoly(m,[np.array(P,np.int32)],1); return m>0
al=[i[...,3]>128 for i in IM]; LB=[np.where(a,3,0).astype(np.uint8) for a in al]
tail=SX([(585,200),(740,200),(740,372),(690,372),(650,340),(612,308),(588,290)]); far=[SX([(150,530),(236,540),(250,600),(241,655),(234,700),(150,700)]),SX([(478,560),(540,578),(600,600),(622,628),(638,660),(636,675),(500,675)])]
for v,f in((3,lambda P:P),(1,MR)): LB[v][poly(f(tail))&al[v]]=8; [LB[v].__setitem__(poly(f(p)),0) for p in far]
BX_=lambda P:[(1000+(x-163)*3.42,548+(y-26)*3.42) for x,y in P]; LB[2][poly(BX_([(112,212),(135,196),(195,196),(222,220),(225,275),(200,300),(130,300),(108,270)]))&al[2]]=8
np.savez(D+f'lab_{k}.npz',L=np.stack(LB),C=np.array(C)); [cv2.imwrite(f'{D}W{k}_{v}.png',IM[v]) for v in range(4)]
if len(sys.argv)>1 and sys.argv[-1]=='lab':
    o=[]; 
    for v in range(4): b=IM[v][...,:3]*(IM[v][...,3:]/255.)+60*(1-IM[v][...,3:]/255.); b[LB[v]==0]*=.6; b[LB[v]==8]=b[LB[v]==8]*.6+100; b[::200]=200; b[:,::200]=200; o.append(b)
    cv2.imwrite(S+'ev/F.jpg',cv2.resize(np.hstack(o)[480:],None,fx=.3,fy=.3,interpolation=cv2.INTER_AREA)); raise SystemExit
G=6; ny=402; z0,z1=-960,1140; nz=(z1-z0)//G; nx=212; gx=(np.arange(nx)-nx/2+.5)*G; gz=z0+(np.arange(nz)+.5)*G; gy=(np.arange(ny)+.5)*G
row=lambda m:np.array([(np.nan,np.nan) if not len(q) else (q[0],q[-1]+1) for q in [np.where(m[min(int(y),2399)])[0] for y in gy]],float)
def fr(a,s=2.5):
    i=np.arange(len(a)); g=~np.isnan(a[:,0]); return np.stack([gaussian_filter1d(np.interp(i,i[g],a[g,c]),s) for c in range(a.shape[1])],1)
S3=(LB[3]==3)
def sup(V,y,cx,wx,cz,wb,wf,P=2.2,Pf=None):
    X=np.abs((gx-cx)/wx); Zd=gz-cz; Z=np.abs(Zd/np.where(Zd>0,wf,wb)); r=((X**P)[None]+(Z**P)[:,None])**(1/P)
    if Pf: r=np.where((Zd>0)[:,None],((X**Pf)[None]+(Z**Pf)[:,None])**(1/Pf),r)
    V[y]=np.maximum(V[y],np.clip((1-r)*min(wx,wb,wf)/G+.5,0,1))
YY,ZZ,XX=np.meshgrid(gy,gz,gx,indexing='ij',sparse=True)
def ell(V,c,r,rot=0,P=2.):
    y,z,x=YY-c[1],ZZ-c[2],XX-c[0]; ca,sa=np.cos(rot),np.sin(rot); y,z=y*ca+z*sa,-y*sa+z*ca; q=(np.abs(x/r[0])**P+np.abs(y/r[1])**P+np.abs(z/r[2])**P)**(1/P); np.maximum(V,np.clip((1-q)*min(r)/G+.5,0,1),out=V)
# 頭：横の絵の高さごとの前後と、正面の絵の幅
hr=fr(row(S3&poly(SX([(20,10),(420,10),(420,270),(395,285),(330,300),(260,340),(200,352),(20,352)]))),3); hb=1080-hr[:,1]; hf=1080-hr[:,0]
fw=row(al[0]&poly([(300,400),(1700,400),(1700,1330),(300,1330)])); fw=fr(np.stack([(fw[:,1]-fw[:,0])/2]*2,1),4)[:,0]; H=np.zeros((ny,nz,nx),np.float32)
base=np.interp(gy,[560,640,760,850,960,1042,1140,1250,1330,1400],[500,680,830,860,820,792,775,740,690,600]); c0=np.interp(gy,[560,700,1000,1400],[330,360,400,430]); top_=560
hbk=np.where(gy>1230,np.interp(gy,[1230,1420],[hb[205],250]),hb); fw=np.where(gy>1255,np.interp(gy,[1255,1330,1420],[fw[209],440,330]),fw)
op=lambda m:cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))>0
tw=row(op(al[0])&(yg<1000)); tw=fr(np.stack([(tw[:,1]-tw[:,0])/2]*2,1),2)[:,0]; tr=1080-fr(row(op(S3)&(yg<1000)&(xg<1100)),2); y0_=np.where(op(al[0]).any(1)&op(S3&(xg<1100)).any(1))[0][0]; print('頭の上',y0_,tw[[100,105,110,120]].round(),tr[[100,105,110,120]].round())
for y in range(ny):
    yy=gy[y]
    if y0_-6<yy<1420:
        t_=ss(760,900,yy); e=np.sqrt(min(1,max(.02,(yy-(y0_-6))/60))); b1=tr[y,1]+14; f1=min(tr[y,0]-14,960); m1=(b1+f1)/2; b1=m1-(m1-b1)*e; f1=m1+(f1-m1)*e; b2=min(hbk[y],c0[y]-40); f2=max(min(base[y],hf[y]),c0[y]+40)
        w_=(tw[y]-14)*e*(1-t_)+fw[y]*.98*t_; b_=b1*(1-t_)+b2*t_; f_=f1*(1-t_)+f2*t_; cc_=m1*(1-t_)+c0[y]*t_; sup(H,y,0,max(w_,12),cc_,max(cc_-b_,12),max(f_-cc_,12),2.1)
Mz=np.zeros_like(H); ell(Mz,(0,1190,800),(262,178,232)); ell(Mz,(0,1262,770),(225,130,225)); ell(Mz,(0,1085,860),(92,120,150),-.3); ell(Mz,(0,820,740),(310,170,215),.15); ell(Mz,(0,905,770),(270,85,150)); H=np.maximum(H,gaussian_filter(Mz,1.5)); H=gaussian_filter(H,3.0); 
HS=gaussian_filter(H,7.0); Ew=np.minimum(1,np.exp(-(((np.abs(XX)-165)/95.)**2+((YY-1035)/62.)**2)**2)*1.0)*(ZZ>500); H=H*(1-Ew)+np.maximum(HS,H*.5)*Ew; H=gaussian_filter(H,1.0)
def zs(x,y): c=H[int(y/G),:,int(x/G+nx/2)]; q=np.where(c>.5)[0]; return gz[q[-1]]
EZ=np.mean([zs(150+a,1040+b) for a in(-20,0,20) for b in(-14,0,14)]); print('目の深さ',EZ); No=np.zeros_like(H); ell(No,(0,1134,1006),(68,52,56),0,2.3); H=np.maximum(H,gaussian_filter(No,.8))
# 胴
B=np.zeros_like(H); ch=1080-fr(row(S3&poly(SX([(130,350),(700,350),(700,560),(130,560)]))),3)[:,0]; cw=np.interp(gy,[1300,1400,1500,1650,1800,2000],[330,385,415,425,410,380])
for y in range(ny):
    yy=gy[y]
    if 1290<yy<2010: f_=ch[y] if yy>1430 else np.interp(yy,[1290,1430],[640,ch[239]]); f_=min(f_,np.interp(yy,[1850,2010],[ch[int(1850/G)],470])); sup(B,y,0,cw[y],330,330,f_-330,2.2,1.7)
cl=[]; m=S3&poly(SX([(395,270),(720,270),(720,480),(700,520),(395,520)]))
for z in gz: q=np.where(m[:,int(np.clip(1080-z,0,1999))])[0]; cl.append(q[0] if len(q) else np.nan)
cl=np.array(cl); g_=~np.isnan(cl); g_&=(gz>-700); tt=gaussian_filter1d(np.interp(gz,gz[g_],cl[g_]),3); tt=np.where(gz>60,np.interp(gz,[60,260,520],[tt[int((60-z0)/G)],1300,1330]),tt); bb=np.interp(gz,[-790,-700,-600,-400,-250,-100,100,560],[1800,1960,2050,2030,1985,1975,1985,1960]); print('背',tt[::30].round())
for i,z in enumerate(gz):
    if -725<z<560:
        t_,b_=tt[i],bb[i]; e=1.
        if z<-490: e=np.sqrt(max(.0,1-((-490-z)/235)**2)); m_=(t_+b_)/2; t_=m_-(m_-t_)*(.25+.75*e); b_=m_+(b_-m_)*(.25+.75*e)
        W_=np.interp(z,[-620,-450,-200,100,350,560],[375,392,375,385,410,390])*(.25+.75*e); c_=(t_+b_)/2; h_=(b_-t_)/2; P=2.2; r=((np.abs((gy-c_)/h_)**P)[:,None]+(np.abs(gx/W_)**P)[None])**(1/P); B[:,i]=np.maximum(B[:,i],np.clip((1-r)*min(W_,h_)/G+.5,0,1))
def legs(P,yt,xo,xi,tp,y9=2386):
    s=1080-fr(row(S3&poly(SX(P))),3)[:,::-1]
    for y in range(ny):
        yy=gy[y]
        if yt<yy<y9:
            s_=s[max(y,int(P[0][2]) if len(P[0])>2 else 0)]; e=.68+.32*np.sqrt(max(0,1-max(0,(yy-(y9-34))/34)**2)); o_,i_=np.interp(yy,*xo),np.interp(yy,*xi); t=ss(yt,yt+tp,yy); zb,zf=s_; zb=max(zb,np.interp(yy,[1650,1800,1880],[-560,-735,-950]))
            for g in(-1,1): sup(B,y,g*(o_+i_)/2,(o_-i_)/2*e*(.7+.3*t),(zb+zf)/2,(zf-zb)/2*e*(.6+.4*t),(zf-zb)/2*e*(.6+.4*t),2.2)
    return s
lf=legs([(236,540),(250,600),(241,655),(234,712),(420,712),(420,565),(392,540)],1700,([1700,1900,2100,2250,2330,2390],[390,392,388,385,385,375]),([1700,1900,2100,2250,2330,2390],[60,62,66,70,64,72]),280)
lh=legs([(505,560),(540,578),(600,600),(622,628),(638,660),(636,700),(780,700),(780,500),(500,500)],1650,([1650,1800,2000,2200,2330,2390],[385,392,388,380,384,374]),([1650,1800,2000,2200,2330,2390],[60,70,84,88,80,86]),300); print('脚',lf[[330,350,370,390]].round().tolist(),lh[[320,340,360,380,395]].round().tolist())
B=gaussian_filter(B,3.0); V=1-(1-B)*(1-H); V=gaussian_filter(V,.8)
def mc(V):
    v,f,_,_=marching_cubes(np.pad(V,1),.5); v-=1; p=np.stack([(gx[0]+v[:,2]*G)*u,(2400-gy[0]-v[:,0]*G)*u,(gz[0]+v[:,1]*G)*u],1); f=f if (np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])*p[f[:,0]]).sum()>0 else f[:,::-1]; return p,f
# しっぽ：巻いた玉
tm=cv2.resize((LB[3]==8).astype(np.float32),(333,400),interpolation=cv2.INTER_AREA)>.5; tm=tm[:, ::-1]; ys,xs=np.mgrid[0:400,0:333]; X1=(332.5-xs)*0; Dt=distance_transform_edt(tm); Rm=Dt.max(); tk=np.sqrt(np.clip(Dt*(2*Rm-Dt),0,None))*1.02; Vt=np.zeros_like(H); 
zc=lambda i:(2000-1998+0)+0
for j in range(nz):
    xi=(1080-gz[j]); q=int((2000-xi)/6)  # 左右を裏返した台紙の列
    if 0<=q<333: Vt[:400,j]=np.clip(tk[:,q][:,None]-np.abs(gx/G)[None]+.5,0,1)
Vt=gaussian_filter(Vt,1.5); M={'core':mc(V),'tail':mc(Vt)}; a_=np.argwhere(Dt>Rm*.85); SK=np.c_[(2400-(a_[:,0]+.5)*6)*u,(1080-(2000-(a_[:,1]+.5)*6))*u]
def ball(cx,cy,cz,rr,nu=14,nv=9):
    P=[];F=[]
    for i in range(nv+1):
        for j in range(nu): a=np.pi*i/nv; b=2*np.pi*j/nu; P.append([(cx+rr*np.sin(a)*np.cos(b))*u,(2400-cy+rr*np.cos(a))*u,(cz+rr*np.sin(a)*np.sin(b))*u])
    for i in range(nv):
        for j in range(nu): a,b=i*nu+j,i*nu+(j+1)%nu; F+=[(a,b,a+nu),(b,b+nu,a+nu)]
    P,F=np.array(P),np.array(F); c=np.array([cx,2400-cy,cz])*u; return P,(F if (np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])*(P[F[:,0]]-c)).sum()>0 else F[:,::-1])
a_,b_=ball(-150,1042,EZ-6,36),ball(150,1042,EZ-6,36); M['eyes']=(np.vstack([a_[0],b_[0]]),np.vstack([a_[1],b_[1]+len(a_[0])]))
g_=[ball(sx*150+sx*8,1042-15,EZ-6+32,7.5,8,6) for sx in(-1,1)]; M['glint']=(np.vstack([g_[0][0],g_[1][0]]),np.vstack([g_[0][1],g_[1][1]+len(g_[0][0])]))
# 毛の盛り上がり：絵の明るい房は高く、すき間は低く
def bp(v):
    g=cv2.cvtColor(IM[v][...,:3],cv2.COLOR_BGR2GRAY).astype(np.float32); a=(LB[v]>0).astype(np.float32); f=lambda s:cv2.GaussianBlur(g*a,(0,0),s)/(cv2.GaussianBlur(a,(0,0),s)+1e-3); h=f(7)-f(34); return np.clip(h/(h[a>0].std()*2),-1,1)*cv2.erode(a,np.ones((9,9)))
bps=[bp(v) for v in range(4)]; st=np.zeros((2400,2000),np.uint8); cv2.polylines(st,[np.array(SX([(178,432),(262,358),(345,310),(440,318)]),np.int32),np.array(SX([(452,312),(458,430),(436,510),(408,560)]),np.int32)],False,1,85); st3=cv2.GaussianBlur(st.astype(np.float32),(0,0),4)
for n in('core','tail'):
    p,f=M[n]; from yokw_s import smooth; p=smooth(p,f,5); N=vnorm(p,f); d_=np.zeros(len(p)); w_=np.zeros(len(p)); hp=np.zeros(len(p))
    for v in range(4):
        X=[p[:,0]/u+C[0],p[:,2]/u+C[1],-p[:,0]/u+C[2],-p[:,2]/u+C[3]][v]; nd=[N[:,2],-N[:,0],-N[:,2],N[:,0]][v]; w=np.clip(nd-.15,0,1)**2; c=[2400-p[:,1]/u,X]; d_+=w*map_coordinates(bps[v],c,order=1); w_+=w
        if v in(1,3): hp=np.maximum(hp,ss(.1,.4,nd)*map_coordinates(st3 if v==3 else st3[:,::-1],c,order=1))
    d_/=np.maximum(w_,.05); nos=(np.abs(p[:,0]/u)<74)&(np.abs(2400-p[:,1]/u-1134)<58)&(p[:,2]/u>930); eye=np.minimum(np.hypot(np.abs(p[:,0]/u)-150,(2400-p[:,1]/u-1042)),200); q=(1-hp)*np.where(nos,0,1)*np.where(p[:,2]/u>600,ss(30,75,eye),1)
    amp=15 if n=='core' else 12; M[n]=(p+N*((d_*amp*q+hp*7*(n=='core'))*u)[:,None],f)
J=dict(neck=(1370,330),hip=(1560,-560),sp=(1500,-120),ax=225,hx=235,fz=[(1560,360),(2010,350),(2280,400)],hz=[(1560,-600),(2030,-640),(2270,-700)],tail=(1440,-640))
pickle.dump(dict(M=M,EYE=None,C=C,SK=SK,J=J,TF=dict(n=620,body=(26,46),head=(48,92),w=8.5,neck=1290,face=(930,1420,620),feet=2290,strap=1),TG=dict(core=30000,tail=2600)),open(D+f'vol_{k}.pkl','wb')); print({a:(len(b[0]),len(b[1])) for a,b in M.items()})
