# 四つ足（猫）。横の絵の輪郭を主に、正面と後ろの幅を合わせ、体は一枚の皮でつなぐ
import sys,json,pickle; from ko import *; from scipy.ndimage import gaussian_filter,gaussian_filter1d,distance_transform_edt; from skimage.measure import marching_cubes; from scipy.spatial import cKDTree; from skimage.morphology import skeletonize
k='07'; T=1.72; u=T/2400; C=[912,900,938,1110]; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
IM=[cv2.imread(f'{D}K{k}_{v}.png',-1) for v in range(4)]
if IM[0].shape[2]==3: raise SystemExit('alpha')
# 高さを正面にそろえる
AF=[(1,0,0),(1.0155,900,-4),(1.004,938,-14),(1.0155,1110,-4)]
for v in(1,2,3): s,cx,dy=AF[v]; IM[v]=cv2.warpAffine(IM[v],np.float32([[s,0,cx-cx*s],[0,s,dy]]),(2000,2400),flags=cv2.INTER_CUBIC)
def w1(P,v): s,cx,dy=AF[v]; return [((x-cx)*s+cx,y*s+dy) for x,y in P]
def poly(P): m=np.zeros((2400,2000),np.uint8); cv2.fillPoly(m,[np.array(P,np.int32)],1); return m>0
al=[]
for v in range(4): a=(IM[v][...,3]>128).astype(np.uint8); al.append(cv2.morphologyEx(a,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))>0)
mir=lambda P:[(2010-x,y) for x,y in P]
tail1=[(-10,380),(800,380),(800,830),(560,830),(430,745),(345,860),(345,960),(385,1040),(425,1085),(375,1180),(330,1295),(-10,1295)]
farF1=[(1560,1690),(1505,1760),(1455,1850),(1436,1920),(1430,2000),(1440,2080),(1462,2150),(1490,2195),(1545,2225),(1590,2250),(1612,2300),(1700,2320),(1700,1690)]; farH1=[(735,1790),(690,1850),(600,1900),(560,1940),(545,2000),(600,2100),(650,2190),(650,2260),(1000,2260),(1000,1790)]
orn1=[(1640,60),(1740,60),(1740,390),(1690,380),(1650,360)]; ear2_1=[(1602,130),(1690,130),(1690,370),(1660,395),(1625,330),(1598,240)]
SD={1:(tail1,farF1,farH1,orn1,ear2_1),3:tuple(mir(P) for P in(tail1,farF1,farH1,orn1,ear2_1))}
LB=[np.zeros((2400,2000),np.uint8) for _ in range(4)]
for v in range(4): LB[v][al[v]]=3
for v in(1,3):
    q=[poly(w1(P,v)) for P in SD[v]]; LB[v][q[0]&(LB[v]>0)]=8; 
    for m in q[1:]: LB[v][m]=0
LB[0][poly([(840,-10),(980,-10),(980,325),(840,325)])&(IM[0][...,3]>128)]=4; LB[0][poly([(1290,1170),(1330,1170),(2000,1170),(2000,2050),(1215,2050),(1230,1840),(1290,1760),(1318,1600),(1325,1400)])]=0
LB[0][poly([(400,1880),(625,1880),(650,2000),(655,2150),(630,2230),(600,2300),(400,2300)])]=0; LB[0][poly([(1400,1880),(1190,1880),(1180,2000),(1165,2150),(1180,2230),(1210,2300),(1400,2300)])]=0
t2=[(845,1295),(1010,1290),(1070,1330),(1130,1420),(1165,1600),(1240,1760),(1330,1740),(1600,1700),(1600,2190),(1100,2170),(960,2100),(850,1900),(780,1700),(775,1500),(800,1370)]; LB[2][poly(w1(t2,2))]=0; LB[2][poly(w1([(840,-10),(1030,-10),(1030,325),(840,325)],2))&(IM[2][...,3]>128)]=4; LB[2][poly([(805,1900),(1035,1900),(1035,2400),(805,2400)])]=0
# しっぽに隠れたおしりは、見えている左の毛並みを鏡にうつして補う
h_=poly(w1(t2,2)); xx=np.arange(2000); mx=np.clip(2*938-xx,0,1999); ok2=(LB[2]==3)&~cv2.dilate(h_.astype(np.uint8),np.ones((13,13))).astype(bool); I2=IM[2].copy(); mI=I2[:,mx]; mo=ok2[:,mx]; f_=(~ok2)&mo&(np.arange(2400)[:,None]>1200)&(np.arange(2400)[:,None]<2140); I2[f_]=mI[f_]; ok2|=f_
ok2_=ok2.copy()
for y in range(1230,1900): # 残ったまん中は、左右のふちから折り返す
    q=np.where(ok2[y,:938])[0]; 
    if not len(q): continue
    e_=q[-1]-3; q2=np.where(ok2[y,938:])[0]; r_=938+q2[0]+3 if len(q2) else 1250; w_=85; hx=np.arange(e_,r_); t_=(hx-e_); f__=t_//w_; t_=np.where(f__%2==0,t_%w_,w_-t_%w_); yy_=np.clip(y+np.array([0,0,46,46,-58,-58,31,31,0,0,0])[np.clip(f__,0,10)],1300,1890); I2[y,hx]=IM[2][yy_,(np.array([(lambda q:q[-1]-3 if len(q) else e_)(np.where(ok2_[a,:938])[0]) for a in np.unique(yy_)])[np.unique(yy_,return_inverse=True)[1]]-t_).astype(int)]; ok2[y,e_:r_+1]=True
LB[2][ok2]=np.where(LB[2][ok2]==4,4,3); IM[2]=I2
np.savez(D+f'lab_{k}.npz',L=np.stack(LB),C=np.array(C)); [cv2.imwrite(f'{D}W{k}_{v}.png',IM[v]) for v in range(4)]
if len(sys.argv)>1 and sys.argv[1]=='lab':
    o=[]; pal=np.array([(0,0,0),(0,0,255),(0,255,255),(0,200,0),(255,0,255),(255,200,0),(0,120,255),(200,200,0),(255,255,255)],float)
    for v in range(4): b=IM[v][...,:3]*(IM[v][...,3:]/255.)+60*(1-IM[v][...,3:]/255.); o.append(np.where((LB[v]>0)[...,None],b*.6+pal[LB[v]]*.4,b*.5))
    cv2.imwrite(S+'ev/F.jpg',cv2.resize(np.vstack([np.hstack(o[:2]),np.hstack(o[2:])]),None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA)); raise SystemExit
# ---- 体積。1ます6px。軸は y(下へ), z(前へ), x
G=6; ny=402; z0,z1=-960,1180; nz=(z1-z0)//G; nx=172; gx=(np.arange(nx)-nx/2+.5)*G; gz=z0+(np.arange(nz)+.5)*G; gy=(np.arange(ny)+.5)*G
row=lambda m,cx,sg=1:(lambda r:[(np.nan,np.nan) if not len(q) else tuple(sorted(((q[0]-cx)*sg,(q[-1]+1-cx)*sg))) for q in r])([np.where(m[min(int(y),2399)])[0] for y in gy])
def fillrow(a,s=2.5):
    a=np.array(a,float); i=np.arange(len(a)); g=~np.isnan(a[:,0]); o=a.copy()
    for c in(0,1): o[:,c]=gaussian_filter1d(np.interp(i,i[g],a[g,c]),s)
    return o,(i[g][0],i[g][-1])
side=lambda P:(lambda A,B:np.nanmean(np.stack([A,B]),0))(np.array(row(al[1]&(LB[1]==3)&poly(w1(P,1)),C[1]),float),np.array(row(al[3]&(LB[3]==3)&poly(w1(mir(P),3)),C[3],-1),float))
half=lambda m,cx:(lambda a:np.nanmean(np.abs(np.stack([a[:,0],a[:,1]])),0))(np.array(row(m,cx),float))
def sup(V,y,cx,wx,cz,wzb,wzf,P=2.2,wo=None,Pf=None): # 横向きの断面
    X=np.abs((gx-cx)/np.where((gx-cx)*np.sign(cx or 1)>0,wo or wx,wx))**P; Zd=gz-cz; Z0=np.abs(Zd/np.where(Zd>0,wzf,wzb)); r=(X[None,:]+(Z0**P)[:,None])**(1/P)
    if Pf: r=np.where((Zd>0)[:,None],((X**(Pf/P))[None,:]+(Z0**Pf)[:,None])**(1/Pf),r)
    V[y]=np.maximum(V[y],np.clip((1-r)*min(wx,wzb,wzf)/G+.5,0,1))
B=np.zeros((ny,nz,nx),np.float32); import warnings; warnings.simplefilter('ignore')
# 頭
hp=[(1130,880),(1150,1000),(1300,1010),(1500,1000),(1700,1040),(2000,1040),(2000,300),(1690,300),(1650,420),(1600,470),(1290,560),(1240,420),(1130,500)]
hs,(a,b)=fillrow(side(hp),3); fw=half(al[0]&(LB[0]==3)&poly([(470,560),(1360,560),(1400,1040),(430,1040)]),C[0]); fw=np.where((gy>575)&(gy<985),fw,np.nan); K=np.interp(gy,[318,340,380,430,500,575],[10,110,205,290,375,425]); fw=np.where(gy<=575,K,fw); kn=np.interp(gy,[985,1010,1040,1075],[345,300,220,90]); fw=np.where(gy>=985,kn,fw); fw=gaussian_filter1d(np.interp(gy,gy[~np.isnan(fw)],fw[~np.isnan(fw)]),3)
fr=np.interp(gy,[330,400,500,600,700,780,860,940,1000,1060],[800,870,945,965,945,925,905,880,840,760]); bk=np.interp(gy,[330,400,500,600,700,800,900,1000,1060],[640,420,310,268,250,240,250,330,420]); cz=np.interp(gy,[330,450,700,900,1060],[720,640,560,570,590])
H=np.zeros_like(B)
for y in range(ny):
    if 322<gy[y]<1066: 
        f_=min(fr[y],hs[y,1]) if a<=y<=b and hs[y,1]>700 else fr[y]; P=1.75
        sup(H,y,0,fw[y],cz[y],cz[y]-bk[y],f_-cz[y],P if gy[y]>520 else 2.0)
YY,ZZ,XX=np.meshgrid(gy,gz,gx,indexing='ij',sparse=True)
def ell(V,c,r,rot=0,P=2.):
    y,z,x=YY-c[1],ZZ-c[2],XX-c[0]; ca,sa=np.cos(rot),np.sin(rot); y,z=y*ca+z*sa,-y*sa+z*ca; q=(np.abs(x/r[0])**P+np.abs(y/r[1])**P+np.abs(z/r[2])**P)**(1/P); np.maximum(V,np.clip((1-q)*min(r)/G+.5,0,1),out=V)
Mz=np.zeros_like(B); ell(Mz,(0,862,840),(178,128,195)); ell(Mz,(-78,890,900),(95,80,128)); ell(Mz,(78,890,900),(95,80,128)); ell(Mz,(0,965,870),(105,62,130)); ell(Mz,(0,740,870),(92,190,118),-.28); ell(Mz,(0,832,985),(50,34,72)); H=np.maximum(H,gaussian_filter(Mz,1.0)); H=gaussian_filter(H,2.0)
# 耳。前と外へ開いたくぼみ
E=np.zeros_like(B); Ei=np.zeros_like(B); eo=half(al[0]&(LB[0]==3)&(np.arange(2400)[:,None]<560),C[0]); xi=np.interp(gy,[60,100,150,200,250,300,350,420,520],[415,345,285,240,200,160,130,120,150]); es,_=fillrow(side([(1250,30),(1720,30),(1690,300),(1660,420),(1640,560),(1280,560),(1240,420)]),2)
for y in range(ny):
    yy=gy[y]
    if 62<yy<560 and not np.isnan(eo[y]):
        o_=eo[y]; i_=min(xi[y],o_-16); zb,zf=es[y] if yy<330 else (np.interp(yy,[330,450,560],[es[int(330/G),0],410,420]),np.interp(yy,[330,450,560],[es[int(330/G),1],740,700]))
        for s in(-1,1):
            c=s*(o_+i_)/2; wx=(o_-i_)/2; zc=(zb+zf)/2; wz=max((zf-zb)/2,12); sup(E,y,c,wx,zc,wz,wz,2.0)
            if 105<yy<500: q_=1-.55*ss(400,500,yy); sup(Ei,y,c+s*wx*.10,wx*.74*q_,zc+wz*.62,wz*.95*q_,wz*.9*q_,2.0)
E=gaussian_filter(E*(1-gaussian_filter(Ei,1.)*.98),.9)
# 首と胸（横向きの断面）、胴（前後の断面）
nw=half(al[0]&(LB[0]==3)&(np.arange(2400)[:,None]>1040)&(np.arange(2400)[:,None]<1880)&poly([(400,1000),(1330,1000),(1310,1900),(400,1900)]),C[0]); nw=np.where((gy>1075)&(gy<1850),nw,np.nan); nw=np.interp(gy,gy[~np.isnan(nw)],nw[~np.isnan(nw)]); nw=np.where(gy<1075,np.interp(gy,[860,960,1075],[240,280,nw[int(1080/G)]]),nw); nw=gaussian_filter1d(nw,3)
ch,(a,b)=fillrow(side([(1040,880),(1160,870),(1250,1040),(1650,1040),(1760,1040),(1760,1800),(1040,1800)]),3); nb=np.interp(gy,[880,940,1000,1080,1300,1750],[255,225,175,170,190,300])
for y in range(ny):
    yy=gy[y]
    if 880<yy<1790:
        f_=np.interp(yy,[880,1000,1060,1090],[700,765,785,ch[int(1096/G),1]]) if yy<1090 else ch[y,1]; f_-=0; 
        if yy>1640: f_=min(f_,np.interp(yy,[1640,1790],[ch[int(1640/G),1],480]))
        c_=(nb[y]+f_)/2; sup(B,y,0,nw[y]*np.interp(yy,[1500,1790],[1,.8]),c_,c_-nb[y],f_-c_,2.25,Pf=np.interp(yy,[1450,1750],[1.3,2.1]))
cols=np.stack([np.stack([ (lambda q:(q[0],q[-1]) if len(q) else (np.nan,np.nan))(np.where((al[v]&(LB[v]==3)&poly(w1(P,v)))[:,int(np.clip(C[v]+(z if v==1 else -z),0,1999))])[0]) for z in gz]) for v,P in((1,[(270,960),(1230,960),(1230,1850),(1100,1850),(800,1850),(700,1850),(270,1700)]),(3,mir([(270,960),(1230,960),(1230,1850),(1100,1850),(800,1850),(700,1850),(270,1700)])))])
tb=np.nanmean(cols,0); g_=~np.isnan(tb[:,0]); tt=gaussian_filter1d(np.interp(gz,gz[g_],tb[g_,0]),3); bb=np.interp(gz,[-620,-560,-450,-300,-200,-80,0,150,300,500],[1500,1640,1740,1790,1800,1775,1765,1785,1800,1790])
rw=half(al[2]&(LB[2]>0)&poly([(400,1000),(1480,1000),(1330,1700),(1330,1900),(500,1900)]),C[2]); rw=np.where((gy>1000)&(gy<1720),rw,np.nan); rw=gaussian_filter1d(np.interp(gy,gy[~np.isnan(rw)],rw[~np.isnan(rw)]),4); print('後ろ幅',rw[[200,220,240,260,280]].round())
R=np.zeros_like(B)
for i,z in enumerate(gz):
    if -625<z<480:
        t_,b_=tt[i],bb[i]; 
        if z<-470: e=np.sqrt(max(0,1-((-470-z)/150)**2)); m_=(t_+b_)/2; t_,b_=max(t_,m_-(m_-t_)*(.35+.65*e)),m_+(b_-m_)*(.3+.7*e)
        W_=np.interp(z,[-625,-600,-540,-450,-300,-100,100,300,480],[150,240,330,385,400,365,350,380,390]); c_=(t_+b_)/2; h_=(b_-t_)/2; P=2.3; Yd=np.abs((gy-c_)/h_)**P; Xd=np.abs(gx/W_)**P; r=(Yd[:,None]+Xd[None,:])**(1/P); R[:,i]=np.clip((1-r)*min(W_,h_)/G+.5,0,1)
B=np.maximum(B,R)
# 脚
def legs(P,prow,yt,xc,y9=2388,tp=0):
    s,(a,b)=fillrow(side(P),2.5)
    for y in range(ny):
        yy=gy[y]
        if yt<yy<y9:
            zb,zf=s[min(y,b)]; o_,i_=np.interp(yy,*xc[0]),np.interp(yy,*xc[1]); e=np.sqrt(max(0,1-max(0,(yy-(y9-26))/26)**2))*.35+.65; c_=(zb+zf)/2; w_=(zf-zb)/2*e; t=ss(yt,yt+tp,yy) if tp else 1; w_*=.6+.4*t
            for g in(-1,1): sup(B,y,g*(o_+i_)/2,(o_-i_)/2*e*(.7+.3*t),c_,w_,w_,2.3)
    return s
lf=legs([(1215,1700),(1560,1700),(1530,1760),(1478,1850),(1490,1960),(1500,2060),(1560,2160),(1600,2210),(1640,2250),(1640,2400),(1200,2400),(1200,1800)],0,1500,(([1500,1700,1800,1900,2000,2100,2200,2280,2330,2390],[395,375,340,304,270,258,262,283,296,290]),([1500,1700,1800,1900,2000,2100,2200,2280,2330,2390],[60,60,58,50,50,58,62,54,46,52])),tp=260)
lh=legs([(250,1640),(760,1640),(735,1790),(690,1850),(600,1900),(560,1940),(545,2000),(600,2100),(650,2190),(680,2230),(680,2400),(250,2400)],0,1400,(([1400,1500,1700,1800,1900,2000,2100,2200,2280,2330,2390],[380,398,392,372,358,352,342,340,356,368,360]),([1400,1500,1700,1800,1900,2000,2100,2200,2280,2330,2390],[90,90,95,110,122,126,122,118,110,102,108])),tp=300)
print('前脚',lf[[320,340,360,380,395]].round(),'後ろ脚',lh[[300,320,340,360,380,395]].round())
B=gaussian_filter(B,2.6); B=1-(1-B)*(1-np.maximum(H,E)); B=gaussian_filter(B,.8)
def mc(V,oz=0,ox=0,g=G,lev=.5):
    v,f,_,_=marching_cubes(np.pad(V,1),lev); v-=1; p=np.stack([(gx[0]+v[:,2]*G)*u,(2400-gy[0]-v[:,0]*G)*u,(gz[0]+v[:,1]*G)*u],1); f=f if (np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])*p[f[:,0]]).sum()>0 else f[:,::-1]; return p,f
M={'core':mc(B)}; nn=vnorm(*M['core']); c_=M['core'][0].mean(0); print('外向き',((M['core'][0]-c_)*nn).sum(1).mean())
# しっぽ
tm=cv2.resize((((LB[1]==8)&al[1]).astype(np.float32)+cv2.warpAffine(((LB[3]==8)&al[3]).astype(np.float32),np.float32([[-1,0,2010],[0,1,0]]),(2000,2400)))/2,(333,400),interpolation=cv2.INTER_AREA)>.5; ys,xs=np.mgrid[0:400,0:333]
tm|=(((xs*6-400)/100.)**2+((ys*6-1200)/92.)**2)<1; Dt=distance_transform_edt(tm); sk=skeletonize(tm)&(Dt>8); Rr=Dt[sk]; near=cKDTree(np.argwhere(sk)).query(np.argwhere(np.ones_like(tm)),k=12)[1]; Rm=np.maximum(Rr[near].mean(1).reshape(tm.shape),Dt); tk=np.sqrt(np.clip(Dt*(2*Rm-Dt),0,None)); tk=cv2.GaussianBlur(tk.astype(np.float32),(0,0),1.5)*tm; V=np.clip(tk[:,:,None]-np.abs(gx/G)[None,None]+.5,0,1).astype(np.float32); Vt=np.zeros_like(B); zi=int(round((0-C[1]-z0)/G)); V=gaussian_filter(V,1.); n_=min(333,nz-zi); Vt[:400,max(zi,0):zi+n_]=V[:,max(-zi,0):n_]; M['tail']=mc(Vt); a_=np.argwhere(sk); SK=np.c_[(2400-(a_[:,0]+.5)*6)*u,((a_[:,1]+.5)*6-C[1])*u]
# 頭の飾り。正面の輪郭をまわす
om=(LB[0]==4); yo=np.arange(4,346,3); ro=[]; 
for y in yo: q=np.where(om[min(y,322)])[0]; ro.append((q[-1]-q[0]+1)/2 if len(q) else 4)
ro=np.clip(np.array(ro),4,None); n=20; an=np.arange(n)/n*2*np.pi; vv=np.vstack([np.c_[np.cos(an)*r,np.full(n,y),788-((y-330)*-.04)+np.sin(an)*r*(.55 if y<150 else .9)] for y,r in zip(yo,ro)]); ff=[(i*n+j,(i+1)*n+j,i*n+(j+1)%n) for i in range(len(yo)-1) for j in range(n)]+[((i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n) for i in range(len(yo)-1) for j in range(n)]; ff+=[(0,j,j+1) for j in range(1,n-1)]
p=np.c_[vv[:,0]*u,(2400-vv[:,1])*u,vv[:,2]*u]; ff=np.array(ff); nn=vnorm(p,ff); ff=ff if ((p-np.array([0,0,788*u]))*nn)[:,[0,2]].sum()>0 else ff[:,::-1]; M['orn']=(p,ff)
# ひげ
P0,F0=[],[]; o=0
for s in(-1,1):
    for y0,x1,y1,b in((862,455,850,-18),(885,470,925,-10),(908,430,1010,6),(925,360,1075,16)):
        t=np.linspace(0,1,9)[:,None]; q=np.c_[s*(118+(x1-118)*t[:,0]),y0+(y1-y0)*t[:,0]+b*np.sin(np.pi*t[:,0]),985-330*t[:,0]**1.2]; r=2.6*(1-t[:,0]*.8)
        for i in range(9): 
            for a in range(3): P0.append([q[i,0],q[i,1]+r[i]*np.cos(a*2.094),q[i,2]+r[i]*np.sin(a*2.094)])
        for i in range(8):
            for a in range(3): A,B_=o+i*3+a,o+i*3+(a+1)%3; F0+=[(A,A+3,B_),(B_,A+3,B_+3)] if s<0 else [(A,B_,A+3),(B_,B_+3,A+3)]
        o+=27
p=np.array(P0); M['whisk']=(np.c_[p[:,0]*u,(2400-p[:,1])*u,p[:,2]*u],np.array(F0))
pickle.dump(dict(M=M,EYE=None,C=C,SK=SK,TF=dict(n=420,body=(20,34),head=(22,40),w=5.5,neck=1060,face=(300,1010,560),feet=2250,ears=520,strap=0)),open(D+f'vol_{k}.pkl','wb')); print({a:(len(b[0]),len(b[1])) for a,b in M.items()})
