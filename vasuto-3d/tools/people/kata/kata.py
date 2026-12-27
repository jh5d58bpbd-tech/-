# 四方向の絵の部位分けから、頭（本物の凹凸）・髪・体・腕を起こす
import sys; from ko import *; from spec import SP; from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates; from scipy.interpolate import RBFInterpolator,CubicSpline; from skimage.measure import marching_cubes; import fast_simplification as fs; from scipy.spatial.distance import cdist
k=sys.argv[1]; c=SP[k]; T=1.72; u=T/2400; N=600; h=T/N; W=150; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Y=lambda py:(2400-np.asarray(py,float))*u
# 1 部位の地図
def labels(v,w=7):
    im=cv2.imread(f'{D}K{k}_{v}.png',-1); [cv2.fillPoly(im,[np.array(p,np.int32)],(0,0,0,0)) for p in c.get('erase',{}).get(v,[])]; al=im[...,3]>120; H,Wd=al.shape; L=np.full((H,Wd),2,np.int32); b=c['body'][v]
    if b: L[b:]=3
    for l,p in c['poly'][v]: m=np.zeros((H,Wd),np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],1); L[m>0]=l
    ker=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*w+1,)*2); mk=np.zeros((H,Wd),np.int32)
    for l in np.unique(L): mk[cv2.erode((L==l).astype(np.uint8),ker,borderValue=1)>0]=l
    m=mk.copy(); cv2.watershed(cv2.GaussianBlur(im[...,:3],(0,0),1.2),m); f=m<=0; m[f]=L[f]; L=cv2.medianBlur(m.astype(np.uint8),7).astype(np.uint8); L[~al]=0; return im,L
def warpv(v,im,L):
    if v in c.get('warp2',{}): # 目・鼻・口・あご・耳の高さを、正面の絵へそろえる（点ごと）
        a=np.array([(x,yd,ys-yd) for x,yd,ys in c['warp2'][v]]+[(x,y,0) for y in(0,c.get('warpend',520),700) for x in(700,850,1000,1150,1300)]+[(x,y,0) for x in(650,1350) for y in(150,300,420)],float); gx,gy=np.meshgrid(np.arange(500,1501,20),np.arange(0,701,20)); f=RBFInterpolator(a[:,:2]/100,a[:,2],kernel='thin_plate_spline',smoothing=1e-3); d=f(np.stack([gx,gy],-1).reshape(-1,2)/100).reshape(gx.shape); d[0]=0; d[-1]=0; d[:,0]=0; d[:,-1]=0; D_=np.zeros((2400,2000),np.float32); D_[0:701,500:1501]=cv2.remap(d.astype(np.float32),*np.meshgrid((np.arange(1001)/20).astype(np.float32),(np.arange(701)/20).astype(np.float32)),cv2.INTER_LINEAR); xx,yy_=np.meshgrid(np.arange(2000,dtype=np.float32),np.arange(2400,dtype=np.float32)); my=np.maximum(yy_+D_,0); return cv2.remap(im,xx,my,cv2.INTER_CUBIC),cv2.remap(L,xx,my,cv2.INTER_NEAREST)
    kn=c['warp'].get(v)
    if not kn: return im,L
    a=np.array(kn,float); y=np.arange(2400,dtype=np.float32); yv=np.interp(y,a[:,0],a[:,1]); yv=np.where(y>a[-1,0],y+a[-1,1]-a[-1,0],yv); dx=np.interp(y,a[:,0],a[:,2]); mx=(np.arange(2000)[None]+dx[:,None]).astype(np.float32); my=np.repeat(yv[:,None],2000,1).astype(np.float32); return cv2.remap(im,mx,my,cv2.INTER_CUBIC),cv2.remap(L,mx,my,cv2.INTER_NEAREST)
IM,LB=[],[]
LC_=[]
for v in range(4):
    if c.get('ylab'):
        import yl; a,b,q_=yl.lab(v); IM.append(a); LB.append(b); LC_.append(q_); continue
    a,b=warpv(v,*labels(v)); IM.append(a); LB.append(b)
C=list(c['c'])
if C[3] is None: # 左向きの絵のまん中を、右向きの絵の鏡うつしに合わせる
    r=LB[1]>0; b=(0,0)
    for x in range(900,1101,2):
        m=np.zeros_like(r); s=LB[3]>0; M=np.float32([[-1,0,x+C[1]],[0,1,0]]); m=cv2.warpAffine(s.astype(np.uint8),M,(2000,2400))>0; i=(m&r).sum()/(m|r).sum(); b=max(b,(i,x))
    C[3]=b[1]; print('左右の横の一致 %.3f まん中 %d'%b)
if c.get('autoshift'): # 左右の横の絵の、高さごとの前後のずれをそろえる
    mid=lambda v,y:(lambda q:(q[0]+q[-1])/2 if len(q)>20 else np.nan)(np.where(LB[v][y]>0)[0]); ys_=np.arange(0,2400,4); d=np.array([mid(3,y)-(C[3]-(mid(1,y)-C[1])) for y in ys_]); o_=~np.isnan(d); d=gaussian_filter1d(np.interp(ys_,ys_[o_],d[o_]),c['autoshift']); d*=1-ss(1950,2100,ys_); print('高さごとのずれ',np.round(d[::50])); dx=np.interp(np.arange(2400),ys_,d); mx=(np.arange(2000)[None]+dx[:,None]).astype(np.float32); my=np.repeat(np.arange(2400,dtype=np.float32)[:,None],2000,1); IM[3]=cv2.remap(IM[3],mx,my,cv2.INTER_CUBIC); LB[3]=cv2.remap(LB[3],mx,my,cv2.INTER_NEAREST)
wx=[lambda p:(p-C[0])*u,lambda p:(p-C[1])*u,lambda p:-(p-C[2])*u,lambda p:-(p-C[3])*u]   # 正面x 横z 後ろx 横z
np.savez(D+f'lab_{k}.npz',L=np.stack(LC_ or LB),C=np.array(C)); [cv2.imwrite(f'{D}W{k}_{v}.png',IM[v]) for v in range(4)]
if 'lab' in sys.argv:
    COL=np.array([[60,40,60],[120,180,255],[255,120,60],[90,220,90],[60,60,255],[255,255,0],[255,0,255],[0,255,255],[200,200,200],[0,160,255],[160,200,255],[180,0,255]],np.uint8); cv2.imwrite(S+'ev/P.jpg',np.hstack([cv2.resize((IM[v][...,:3]*.5+COL[LB[v]]*.5).astype(np.uint8)[:,550:1450],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA) for v in range(4)])); sys.exit()
# 2 部位ごとの帯の幅
def rows(m,cx,sg): # 行ごとの (左,右) メートル。帯は離れた塊ごと
    o=[]
    for y in range(N):
        r=np.where(m[y*4+2])[0]
        if not len(r): o.append([]); continue
        s=np.split(r,np.where(np.diff(r)>6)[0]+1); q=[((t[0]-cx)*u*sg,(t[-1]+1-cx)*u*sg) for t in s if len(t)>8]; o.append([(min(a,b),max(a,b)) for a,b in q])
    return o
def clean(m,n=9): return cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((n,n),np.uint8)),cv2.MORPH_OPEN,np.ones((n,n),np.uint8))>0
def biggest(m,f=.03): n,l,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8)); g=st[1:,4]; return np.isin(l,1+np.where(g>g.max()*f)[0]) if n>1 else m
g=(np.arange(-W,W)+.5)*h; row=lambda y:(2400-(np.asarray(y)*4+2))*u
def span(o,sm=1.2): # 行ごとの全体の端
    a=np.array([min(s[0] for s in r) if r else np.nan for r in o]); b=np.array([max(s[1] for s in r) if r else np.nan for r in o]); ok=~np.isnan(a)
    if ok.sum()<3: return a,b,ok
    i=np.arange(N); a=gaussian_filter1d(np.interp(i,i[ok],a[ok]),sm); b=gaussian_filter1d(np.interp(i,i[ok],b[ok]),sm); return a,b,ok
def se(V,y,xa,xb,za,zb,P=2.25):
    w=(xb-xa)/2; m=(xa+xb)/2; d=(zb-za)/2; cz=(za+zb)/2
    if w<h or d<h: return
    q=1-(np.abs((g-m)/w)[None,:]**P+np.abs((g-cz)/d)[:,None]**P); np.maximum(V[y],np.clip(q*min(w,d)/h*.5+.5,0,1),out=V[y])
def fin(V,s=(1.2,1,1)): return gaussian_filter(V,s)
new=lambda:np.zeros((N,2*W,2*W),np.float32)
# 3 頭：CC0 の頭を、正面の絵の目印と、横の絵の輪郭へ合わせる
TWP=None
def twist(P,inv=False): # 絵の中の向きへ、首から上だけ回す
    if TWP is None: return P
    a=TWP['th']*ss(TWP['y0'],TWP['y1'],P[...,1])*(-1 if inv else 1); x,z=P[...,0]-TWP['px'],P[...,2]-TWP['pz']; return np.stack([TWP['px']+x*np.cos(a)+z*np.sin(a),P[...,1],TWP['pz']-x*np.sin(a)+z*np.cos(a)],-1)
def headfit():
    from lm import find
    t=np.load(D+f"tpl_{c['tpl']}.npz"); a=IM[0]; b=(a[...,:3]*(a[...,3:]/255.)).astype(np.uint8); L,sc=find(b,*c['face']); np.save(D+f'klm_{k}.npy',L); ok=t['ok']&(t['l'][:,2]>0); Tl=t['l'][ok]; Lx=np.stack([(L[ok,0]-C[0])*u,Y(L[ok,1]),-L[ok,2]*u],1)
    A=Tl-Tl.mean(0); B=Lx-Lx.mean(0); w_=np.ones(len(A)); U_,s_,Vt=np.linalg.svd((B*[1,1,1]).T@A); d=np.sign(np.linalg.det(U_@Vt)); R=U_@np.diag([1,1,d])@Vt; sc_=(s_*[1,1,d]).sum()/(A**2).sum(); yaw=np.arctan2(R[0,2],R[2,2]); pit=np.arcsin(-R[1,2]); print('顔の向き yaw %.1f pitch %.1f 大きさ %.3f'%(np.degrees(yaw),np.degrees(pit),sc_))
    if 'yaw' in c: yaw=np.radians(c['yaw'])
    # 正面向きの人は、傾きを使わず大きさと場所だけ。向いている人は首の軸で回す
    TW=c.get('twist')
    Ry=np.array([[np.cos(yaw),0,np.sin(yaw)],[0,1,0],[-np.sin(yaw),0,np.cos(yaw)]]) if c.get('turn') and not TW else np.eye(3); q=Tl@Ry.T; sx=(Lx[:,:2]-Lx[:,:2].mean(0)); sq=q[:,:2]-q[:,:2].mean(0); s1=(sx*sq).sum()/(sq**2).sum() if not TW else sc_; V=np.vstack([t['v'],t['ve']]); F=np.vstack([t['f'],t['fe']+len(t['v'])]); ne=len(t['v'])
    V=V@Ry.T*s1; q=q*s1; off=np.r_[(Lx[:,:2]-q[:,:2]).mean(0),0]; V=V+off; q=q+off
    # 横の絵から奥行き：耳の場所と鼻先
    earv=earpts(t,Ry,s1,off); sd=LB[1]==1; zs=lambda px:(px-C[1])*u; nose=q[:,2].max(); ny=q[q[:,2].argmax(),1]; ry=int((2400-ny/u)); band=[np.where(LB[1][y]>0)[0].max() for y in range(ry-40,ry+30)]; zn=zs(max(band)); ze=zs(np.mean([p[0] for p in c['earS']])); te=np.mean([earv[s][:,2].mean() for s in 'RL']); kz=(zn-ze)/(nose-te); print('奥行きの倍率 %.2f（鼻先 %.3f 耳 %.3f）'%(kz/1,zn,ze)); kz=np.clip(kz,.85,1.25); tz=zn-nose*kz
    for a_ in(V,q): a_[:,2]=a_[:,2]*kz+tz
    for s in earv: earv[s][:,2]=earv[s][:,2]*kz+tz
    zt=q[:,2].copy(); li=np.where(ok)[0]
    for (i0,i1,px) in c.get('sideZ',[]): # 横の絵で見える目じり・口角の奥行き
        for j in(i0,i1):
            a_=np.where(li==j)[0]
            if len(a_): r_=np.linalg.norm(q[:,:2]-q[a_[0],:2],axis=1); need=zs(px)-q[a_[0],2]; print('奥行き直し mm %d %.1f'%(j,need*1000)); zt+=need*np.exp(-(r_/.022)**2)
    if TW: # 左右の点の組から、まっすぐ向いたときの場所を解く
        th=yaw; pz_=zs(TW['pz']); cs_,sn_=np.cos(th),np.sin(th); mir=np.array([np.linalg.norm(Tl*[-1,1,1]-p_,axis=1).argmin() for p_ in Tl]); mid_=np.abs(Tl[:,0])<.004; zq=q[:,2]; px_=np.median(Lx[mid_,0]-(zq[mid_]-pz_)*sn_); kk_=np.abs(Tl[:,0])<np.quantile(np.abs(Tl[:,0]),.75); zz_=(zq+zq[mir])/2-pz_; sol=np.linalg.lstsq(np.c_[2*zz_[kk_],np.full(kk_.sum(),2.)],(Lx[:,0]+Lx[mir,0])[kk_],rcond=None)[0]; print('解いた向き %.1f度 軸 %.1f'%(np.degrees(np.arcsin(np.clip(sol[0],-.95,.95))),sol[1]/u+C[0])); th=np.arcsin(np.clip(sol[0],-.95,.95)); px_=sol[1]
        if 'yaw' in TW: th=np.radians(TW['yaw']); px_=float(np.median(((Lx[:,0]+Lx[mir,0])/2-zz_*np.sin(th))[kk_]))
        cs_,sn_=np.cos(th),np.sin(th); X_=Lx[:,0]-px_
        keep_=np.abs(Tl[:,0])<np.quantile(np.abs(Tl[:,0]),TW.get('q',.8)); Zs=pz_+(X_+X_[mir])/(2*sn_); a_=TW.get('mix',.35); zt=zq*(1-a_)+np.clip(Zs,zq-.02,zq+.02)*a_; zt=(zt+zt[mir])/2; xs_=px_+(X_-(zt-pz_)*sn_)/cs_; far_=np.sign(Tl[:,0])==np.sign(sn_); dd_=np.abs((xs_-px_)+(xs_-px_)[mir]).mean(); xs_=np.where(far_,2*px_-xs_[mir],xs_); xs_=px_+(xs_-px_)*ss(.0015,.007,np.abs(Tl[:,0])); print('まっすぐにした顔：軸 %.1f px 向き %.1f度 左右の差 mm %.1f'%(px_/u+C[0],np.degrees(th),dd_*1000)); yl_=Lx[:,1]; Lx=np.c_[Lx[:,0],np.where(far_,yl_[mir],yl_),Lx[:,2]]; global TWP; TWP=dict(th=float(th),px=float(px_),pz=float(pz_),y0=float(Y(TW['y1'])),y1=float(Y(TW['y0']))); q0x=q[:,0].copy(); dx_=px_-np.median(q[mid_,0]); V[:,0]+=dx_; q[:,0]+=dx_; [earv[s_].__setitem__((slice(None),0),earv[s_][:,0]+dx_) for s_ in earv]; Lx=np.c_[xs_,Lx[:,1:]]; L=L.copy(); L[ok,0]=xs_/u+C[0]; c['axis']=px_/u
    src=[q]; dst=[np.c_[Lx[:,:2],zt]]
    if TW: src=[q[keep_]]; dst=[dst[0][keep_]]; q=q[keep_]; X_=X_[keep_]; q0k=Tl[keep_]
    # 耳：上、後ろ、下、付け根
    eF,eS=c['earF'],c['earS']; ax=C[0]+c.get('axis',0)
    for s in 'RL':
        if c.get('noear'): break
        ef=c.get('earF'+s) or ([(2*ax-x,y) for x,y in eF] if s=='R' else eF); X=lambda p:(p-C[0])*u
        tg=np.array([[X(ef[0][0]),Y(ef[0][1]),zs(eS[0][0])],[X(ef[1][0]),Y((ef[1][1]+eS[1][1])/2),zs(eS[1][0])],[X(ef[2][0]),Y(ef[2][1]),zs(eS[2][0])]]); src.append(earv[s][:3]); dst.append(tg)
    # 首
    for (y,x0,x1),(ys,zf,zb) in zip(c['neckF'],c['neckS']):
        yy=Y(y); m=np.abs(V[:ne,1]-yy)<.006; m&=np.abs(V[:ne,0]-off[0])<.09*s1; p=V[:ne][m]; xm,zm=(p[:,0].min()+p[:,0].max())/2,(p[:,2].min()+p[:,2].max())/2; X=lambda p:(p-C[0])*u
        src.append(np.array([[p[:,0].min(),yy,zm],[p[:,0].max(),yy,zm],[xm,yy,p[:,2].max()],[xm,yy,p[:,2].min()]])); mx_=X((x0+x1)/2); mz=(zs(zf)+zs(zb))/2; dst.append(np.array([[X(x0),yy,mz],[X(x1),yy,mz],[mx_,yy,zs(zf)],[mx_,yy,zs(zb)]]))
    # 頭の骨：てっぺん、後ろ、左右
    top,hw,zb=c['skull']; p=V[:ne]; hi=p[:,1]>q[:,1].max()+.01; i=[p[:,1].argmax(),np.where(hi)[0][p[hi][:,2].argmin()],np.where(hi)[0][p[hi][:,0].argmin()],np.where(hi)[0][p[hi][:,0].argmax()]]; mxh=(ax-C[0])*u; P0=p[i]; src.append(P0); dst.append(np.array([[P0[0,0],Y(top),P0[0,2]],[P0[1,0],P0[1,1],zs(zb)],[mxh-hw*u,P0[2,1],P0[2,2]],[mxh+hw*u,P0[3,1],P0[3,2]]]))
    src=np.vstack(src); dst=np.vstack(dst); i=[]
    for j in range(len(src)-1,-1,-1):
        if not i or np.linalg.norm(src[i]-src[j],axis=1).min()>.0035: i.append(j)
    dv=dst-src; f=RBFInterpolator(src[i]*10,dv[i],kernel='thin_plate_spline',smoothing=c.get('sm',3e-3)); V=V+f(V*10)
    chk=src+f(src*10); print('目印の残り mm',np.round(np.linalg.norm((chk-dst)[:len(q),:2],axis=1).mean()*1000,2))
    ql=dst[:len(q)].copy(); nV=len(V); V=np.vstack([V,ql])
    # 横顔の線：鼻すじ、口、あごの出入りを、横の絵の輪郭に
    y0,y1=c.get('prof',(int(L[10,1])+5,int(L[152,1])-c.get('chin',16))); ys=np.arange(y0,y1); pz=gaussian_filter1d(np.array([zs(np.where(LB[1][y]>0)[0].max()) for y in ys]).astype(float),2.0); cxf=(L[ok][:,0]*0).sum()
    if 'profskip' in c: k_=(ys>=c['profskip'][0])&(ys<=c['profskip'][1])
    for it in range(3):
        p=V[:ne]; lx=c.get('mid',None); mxx=np.interp(p[:,1],Y(np.array([L[j,1] for j in(152,17,13,0,2,1,195,168,9,10)])),(np.array([L[j,0] for j in(152,17,13,0,2,1,195,168,9,10)])-C[0])*u); mxx=mxx*0+px_ if TW else mxx; near=np.abs(p[:,0]-mxx)<.004; px0_=np.median(mxx[near&(p[:,2]>0)]); vz=[]
        if it==0: Fm_=F[(np.abs(p[np.clip(F,0,ne-1)][:,:,0]-px0_)<.02).any(1)&(F<ne).all(1)&(p[np.clip(F,0,ne-1)][:,:,2]>px0_*0+.0).any(1)]; Em_=np.unique(np.sort(np.vstack([Fm_[:,[0,1]],Fm_[:,[1,2]],Fm_[:,[2,0]]]),1),axis=0)
        ea_,eb_=p[Em_[:,0]],p[Em_[:,1]]
        for y in ys: # 面の断面で、いちばん前を読む
            yy_=Y(y); m=(ea_[:,1]-yy_)*(eb_[:,1]-yy_)<0; w_=((yy_-ea_[m][:,1])/(eb_[m][:,1]-ea_[m][:,1]))[:,None]; r_=ea_[m]+(eb_[m]-ea_[m])*w_; r_=r_[np.abs(r_[:,0]-px0_)<.0035]; vz.append(r_[:,2].max() if len(r_) else np.nan)
        vz=np.array(vz); o=~np.isnan(vz); vz=np.interp(ys,ys[o],vz[o]); dz=np.clip(pz-vz,-.02,.02); dz=np.where(k_,np.interp(ys,ys[~k_],dz[~k_]),dz) if 'profskip' in c else dz; dz=gaussian_filter1d(dz,3); print('横顔の差 mm 平均 %.1f 最大 %.1f'%(np.abs(dz).mean()*1000,np.abs(dz).max()*1000)); mxa=np.interp(V[:,1],Y(np.array([L[j,1] for j in(152,17,13,0,2,1,195,168,9,10)])),(np.array([L[j,0] for j in(152,17,13,0,2,1,195,168,9,10)])-C[0])*u); mxa=mxa*0+px_ if TW else mxa; r=np.abs(V[:,0]-mxa); py=(2400-V[:,1]/u); d_=np.interp(py,ys,dz,left=dz[0],right=dz[-1])*ss(y0-60,y0,py)*(1-ss(y1,y1+40,py)); lo=gaussian_filter1d(dz,14); dl=np.interp(py,ys,lo,left=lo[0],right=lo[-1])*ss(y0-60,y0,py)*(1-ss(y1,y1+40,py)); V[:,2]+=(d_-dl)*np.exp(-(r/.016)**2)+dl*np.exp(-(r/.040)**2)
    ql=V[nV:]; V=V[:nV]
    if TW: # 奥行きが変わった分、正面の絵との重なりを直す
        xs2=px_+(X_-(ql[:,2]-pz_)*sn_)/cs_; dx2=xs2-ql[:,0]; fk_=far_[keep_]; mk_=np.array([np.linalg.norm(q0k*[-1,1,1]-p_,axis=1).argmin() for p_ in q0k]); dx2=np.where(fk_,-dx2[mk_],dx2)*ss(.002,.010,np.abs(q0k[:,0])); print('重なり直し mm %.1f'%(np.abs(dx2).mean()*1000)); i=[]
        for j in range(len(ql)):
            if not i or np.linalg.norm(ql[i]-ql[j],axis=1).min()>.004: i.append(j)
        f2=RBFInterpolator(ql[i]*10,dx2[i],kernel='linear',smoothing=3e-3); far=np.exp(-(np.clip(cdist(V,ql[i]).min(1)-.02,0,None)/.03)**2); V[:,0]+=f2(V*10)*far
    e=[((L[a_,0]+L[b_,0])/2,(L[a_,1]+L[b_,1])/2) for a_,b_ in((33,133),(362,263))]; return V,F,ne,L,e
def earpts(t,Ry,s1,off):
    v=t['v']; a=t['att'][:,2]; o={}
    for s,g_ in(('R',-1),('L',1)):
        p=v[(a>.6)&(v[:,0]*g_>.03)]; back=p[(np.abs(p[:,1]-np.median(p[:,1]))<.012)]; j=[p[p[:,1].argmax()],back[(back[:,2]-back[:,0]*g_*.5).argmin()],p[p[:,1].argmin()]]; o[s]=np.array(j)@Ry.T*s1+off
    return o
if c.get('headmesh'): import yh; HV,HF,XH_=yh.parts(); HNE=len(HV); LM=None; EYE=None
elif not c.get('nohead'): HV,HF,HNE,LM,EYE=headfit(); print('向き',TWP); np.savez(D+f'head_{k}.npz',V=HV,F=HF,ne=HNE,LM=LM,eye=np.array(EYE))
if 'head' in sys.argv:
    o=[]; Nn=vnorm(HV,HF); s=1/u*1.6; cy=Y(330)
    HS=HV; HT=twist(HV)
    for yaw in(0,45,90,-45,180):
        HV=HT if yaw==0 else HS
        a=np.radians(yaw); x=HV[:,0]*np.cos(a)-(HV[:,2])*np.sin(a); z=HV[:,0]*np.sin(a)+HV[:,2]*np.cos(a); nn=Nn@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
        fb,bc,zb=raster(np.stack([400+x*s,430-(HV[:,1]-cy)*s],1),z,HF,800,860); m=fb>=0; n=(nn[HF[fb[m]]]*bc[m][...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; im=np.full((860,800,3),60.); im[m]=np.array([150,175,215.])*(np.clip(n@[.3,.45,.84],0,1)*.75+.2)[:,None]; o.append(im)
    def ill(v): a=IM[v]; b=(a[...,:3]*(a[...,3:]/255.)); return cv2.warpAffine(b,np.float32([[1.6,0,400-C[v]*1.6],[0,1.6,430-330*1.6]]),(800,860))
    pr=lambda a,b:a*.5+b*.5
    cv2.imwrite(S+'ev/P.jpg',np.vstack([np.hstack([ill(0),pr(ill(0),o[0]),o[0],o[1]]),np.hstack([ill(3)[:],pr(ill(3),o[2]),o[2],o[3]])])*1.0); sys.exit()
# 4 立体の場。y 行 × z × x
def tris(V,F,view,res=1): # 面の一番手前の深さ（台紙の画素）
    x=[V[:,0]/u+C[0],V[:,2]/u+C[1],-V[:,0]/u+C[2],-V[:,2]/u+C[3]][view]; d=[V[:,2],-V[:,0],-V[:,2],V[:,0]][view]; return raster(np.stack([x,2400-V[:,1]/u],1)/res,d,F,2000//res,2400//res)[2]
XM={}
def plate(msk,tf,th=2.2): # 絵の形のまま薄い板にする
    ys,xs=np.where(msk); y0,x0=ys.min()-3,xs.min()-3; m=msk[y0:ys.max()+4,x0:xs.max()+4].astype(np.float32); V=np.zeros((7,)+m.shape,np.float32); V[2:5]=cv2.GaussianBlur(m,(0,0),1.0); v,f,_,_=marching_cubes(V,.5); return np.array([tf(a+x0,b+y0,(z_-3)*th) for z_,b,a in v]),f
def orient(p,f): return f if (p[f[:,0]]*np.cross(p[f[:,1]],p[f[:,2]])).sum()>0 else f[:,::-1]
PT={}; yy=np.arange(N); fl=lambda v:LB[v]
lab=lambda v,*l:np.isin(LB[v],l)
def put(name,V,**a): PT[name]=dict(V=V,**a)
# 髪
if (LB[0]==2).any():
    H_=(2,4) if 'city' in c else (2,)
    f0=clean(lab(0,*H_)|lab(0,1)&(np.arange(2400)[:,None]<c.get('hairface',400))); fr=rows(biggest(f0),C[0],1); bk=rows(biggest(clean(lab(2,*H_))),C[2],-1); s1_=rows(biggest(clean(lab(1,*H_))),C[1],1); s3_=rows(biggest(clean(lab(3,*H_))),C[3],-1); V=new()
    if c.get('hairback'): fr=bk # 正面は顔が横を向くので、後ろの幅を使う
    if 'hairpoly' in c:
        pm=[]
        for v_ in range(4): m_=np.zeros((2400,2000),np.uint8); cv2.fillPoly(m_,[np.array(c['hairpoly'][v_],np.int32)],1); im_,m_=warpv(v_,np.zeros((2400,2000,4),np.uint8),m_); m_=cv2.remap(m_,mx,my,cv2.INTER_NEAREST) if v_==3 and c.get('autoshift') else m_; pm.append(m_>0)
        fr=rows(pm[0],C[0],1); bk=rows(pm[2],C[2],-1); s1_=rows(pm[1],C[1],1); s3_=rows(pm[3],C[3],-1)
    fa,fb_,fo=span(fr,c.get('hs',4)); ba,bb,bo=span(bk,c.get('hs',4)); a1,b1,o1=span(s1_,2); a3,b3,o3=span(s3_,2)
    E4=np.full((N,4),np.nan)
    for y in range(N):
        X=[(a,b) for a,b,o in((fa[y],fb_[y],fo[y]),(ba[y],bb[y],bo[y])) if o]; Z=[(a,b) for a,b,o in((a1[y],b1[y],o1[y]),(a3[y],b3[y],o3[y])) if o]
        if X and Z: E4[y]=min(a for a,_ in X),max(b for _,b in X),np.mean([a for a,_ in Z]),np.mean([b for _,b in Z])
    q=np.where(~np.isnan(E4[:,0]))[0]; E5=np.stack([np.interp(yy,q,E4[q,j_]) for j_ in range(4)],1); E6=gaussian_filter1d(E5,c.get('hs2',16),axis=0); hy=c.get('hairlong',(c['cut']-60,c['cut']+20)); t_=np.clip((yy*4-hy[0])/(hy[1]-hy[0]),0,1)[:,None]; E5=E5*(1-t_)+E6*t_
    if 'city' in c: sh=1-.12*np.clip((c['citysplit']-yy*4)/60,0,1); m_=(E5[:,::2]+E5[:,1::2])/2; E5=np.stack([m_[:,0]+(E5[:,0]-m_[:,0])*sh,m_[:,0]+(E5[:,1]-m_[:,0])*sh,m_[:,1]+(E5[:,2]-m_[:,1])*sh,m_[:,1]+(E5[:,3]-m_[:,1])*sh],1)
    for y in list(q)+list(range(q[-1]+1,q[-1]+1+c.get('hairdown',0))):
        d_=y-q[0]; f_=c.get('dome',14); e=(1-(1-d_/f_)**2)**.5 if d_<f_ else 1; e=max(e,.05); tp_=c.get('hairtip'); e*=(1-ss(tp_[0],tp_[1],y*4.)*.93) if tp_ else 1; xa,xb,za_,zb_=E5[y]; mx,mz=(xa+xb)/2,(za_+zb_)/2; se(V,y,mx+(xa-mx)*e,mx+(xb-mx)*e,mz+(za_-mz)*e,mz+(zb_-mz)*e,c.get('hp',2.2))
    if 'city' in c: V[:c.get('hairtop',112)//4]=0
    put('hair',V,l=(2,))
# 体
AU=c.get('autolegs'); core_l=((3,) if AU else (3,7))+((2,) if c.get('hairbody') else ())
arm={'armR':5,'armL':6}
f0=lab(0,*core_l); top=c['cut']; f0[:top-30]=False
shz=c.get('sh',(500,760))
for l in(5,6): # 肩は体の側へ重ねる
    d=cv2.dilate(lab(0,l).astype(np.uint8),np.ones((1,1)))>0
if 'corefill' in c: m_=np.zeros(f0.shape,np.uint8); cv2.fillPoly(m_,[np.array(c['corefill'],np.int32)],1); f0|=m_>0
f0=biggest(clean(f0,13)); sd=[clean(lab(1,3,5,*core_l),9),clean(lab(3,3,6,*core_l),9)]; sd=[s_&(np.arange(2400)[:,None]<(AU['top']+AU.get('over',60) if AU else 2400)) for s_ in sd]
for s_ in sd: s_[:top-30]=False
if 'hem' in c: # すそより下は、布だけを体に入れる
    hm=c['hem']; f0[hm:]&=lab(0,3)[hm:]; sd[0][hm:]&=lab(1,3)[hm:]; sd[1][hm:]&=lab(3,3)[hm:]; e_=c.get('hemend',2400); f0[e_:]=False; f0=biggest(f0,.05)
fr=rows(f0,C[0],1); s1_=rows(biggest(sd[0]),C[1],1); s3_=rows(biggest(sd[1]),C[3],-1); a1,b1,o1=span(s1_,2.5); a3,b3,o3=span(s3_,2.5); za,zb=(a1+a3)/2,(b1+b3)/2; za=np.where(np.isnan(za),0,za); zb=np.where(np.isnan(zb),0,zb); V=new()
if AU: ck=1-.2*ss(AU['top']/4,(AU['top']+AU.get('over',60))/4,yy)
for y in range(N):
    for a,b in fr[y]:
        if AU: a,b=(a+b)/2+(a-b)/2*ck[y],(a+b)/2+(b-a)/2*ck[y]
        if 'toptaper' in c: q0,q1,q2=c['toptaper']; tk=q2+(1-q2)*ss(q0,q1,y*4.); a,b=(a+b)/2-(b-a)/2*tk,(a+b)/2+(b-a)/2*tk
        else: tk=1
        w=(b-a)/2; dz=tk*(zb[y]-za[y])/2*(ck[y] if AU else 1); cz=(za[y]+zb[y])/2; t=y/N; d=dz
        if not(a<=0<=b) and t<=c.get('low',.86): d=min(dz,1.35*w+.012 if t>.5 else 1.2*w+.012)
        se(V,y,a,b,cz-d,cz+d,2.25 if y>top/4+12 else 2.05)
if 'hemcut' in c: # すその高さを、前後左右の絵から向きごとに読む
    H_=c['hemcut']; y0_=H_['y']//4; hx,hz_=[],[]; V[y0_:]=0; a,b=fr[y0_-3][0][0],fr[y0_-3][-1][1]; w=(b-a)/2; mx_=(a+b)/2; d=(zb[y0_-3]-za[y0_-3])/2; cz=(zb[y0_-3]+za[y0_-3])/2
    a2,b2=fr[y0_-60][0][0],fr[y0_-60][-1][1]; gr=(w-(b2-a2)/2)/57; gd=(d-(zb[y0_-60]-za[y0_-60])/2)/57; X_,Z_=np.meshgrid(g,g); nx,nz=(X_-mx_)/w,(Z_-cz)/d; q_=np.hypot(nx,nz)+1e-6; nx,nz=nx/q_,nz/q_
    tb=lambda t,x:np.interp(x,*np.array(sorted(t),float).T); hf=np.where(nz>0,tb(H_['F'],X_/u+C[0]),tb(H_['B'],-X_/u+C[2])); hs=np.where(nx<0,tb(H_['S1'],Z_/u+C[1]),tb(H_['S3'],-Z_/u+C[3])); wf=nz**2; hem_=hf*wf+hs*(1-wf)
    for y in range(y0_,N-1):
        k_=y-y0_; se(V,y,mx_-w-gr*k_*.6,mx_+w+gr*k_*.6,cz-d-gd*k_*.6,cz+d+gd*k_*.6,2.25); V[y]*=np.clip((hem_-(y*4+2))/4+.5,0,1)
put('core',V,l=(3,))
if AU: # 足：正面の左右の塊 × 横の絵。くつは表の奥行き
    m7=clean(lab(0,7) if 'hold' in AU else lab(0,3,7),9); m7[:AU['top']-60]=False; xc=AU.get('xc',C[0]); s7=[clean(lab(1,3,5,7),9),clean(lab(3,3,6,7),9)] if not AU.get('own') else [clean(lab(1,5,7)&(np.arange(2400)[:,None]>AU['own']),9),clean(lab(3,6,7)&(np.arange(2400)[:,None]>AU['own']),9)]
    for s_ in s7: s_[:AU['top']-60]=False
    a1,b1,o1=span(rows(biggest(s7[0]),C[1],1),3); a3,b3,o3=span(rows(biggest(s7[1]),C[3],-1),3); la,lb_=(a1+a3)/2,(b1+b3)/2; PS_={-1:(a1,b1),1:(a3,b3)}; Zt=np.array(AU['Z'],float); py=yy*4+2.
    for n,g_ in(('legR',-1),('legL',1)):
        m=m7.copy(); xs_=np.interp(np.arange(2400),*np.array(AU['xcs'],float).T) if 'xcs' in AU else np.full(2400,xc); m&=(np.arange(2000)[None]<xs_[:,None]) if g_<0 else (np.arange(2000)[None]>=xs_[:,None]); m=biggest(m)
        if 'hold' in AU: m[:AU['hold']]=False
        xa,xb,ox=span(rows(m,C[0],1),2)
        if 'hold' in AU: ox=ox|(yy*4<AU['hold']+8)
        if 'ZL' in AU: la,lb_=PS_[g_]; Zt=np.array(AU['Z'] if g_<0 else AU['ZL'],float) # 右足と左足で前後の位置が違う
        if 'sole' in AU: # 靴の底：いちばん広い所の幅を床まで
            ks=int(AU['sole']/4); a0_,b0_=xa[ks-6:ks+6].min(),xb[ks-6:ks+6].max(); f_=1-.10*ss(AU['sole'],2400,py); m_=(a0_+b0_)/2; h_=(b0_-a0_)/2; kk=(yy>=ks)&(py<2397); xa=np.where(kk,np.minimum(np.where(ox,xa,9),m_-h_*f_),xa); xb=np.where(kk,np.maximum(np.where(ox,xb,-9),m_+h_*f_),xb); ox=np.where(kk,True,ox)
        if g_>0 and 'outL' in AU: lx=(np.interp(py,*np.array(AU['outL'],float).T)-C[0])*u; kk=(py>AU['outL'][0][0]-70)&(py<AU['outL'][-1][0]); xb=np.where(kk,lx,xb)
        V=new(); tb=np.clip((py-Zt[0,0]+80)/80,0,1); da=(np.interp(py,Zt[:,0],Zt[:,1])-C[1])*u; db=(np.interp(py,Zt[:,0],Zt[:,2])-C[1])*u
        for y in range(int(AU.get('from',AU['top']-60)/4),599):
            if not ox[y]: continue
            tp=.8+.2*ss(AU.get('from',AU['top']-60),AU.get('from',AU['top']-60)+60,y*4.); z0=la[y]*(1-tb[y])+da[y]*tb[y]; z1=lb_[y]*(1-tb[y])+db[y]*tb[y]; mx=(xa[y]+xb[y])/2; mz=(z0+z1)/2; se(V,y,mx+(xa[y]-mx)*tp,mx+(xb[y]-mx)*tp,mz+(z0-mz)*tp,mz+(z1-mz)*tp,2.3)
        put(n,V,l=(7,3))
if 'city' in c: # 街の冠：前後の輪郭 × 左右の輪郭。棟ごとの高低がそのまま立つ
    F4=(lab(0,4)|lab(2,4)[:,::-1] if False else lab(0,4)); G4=cv2.warpAffine(lab(2,4).astype(np.uint8),np.float32([[-1,0,C[0]+C[2]],[0,1,0]]),(2000,2400))>0; S1=lab(1,4); S3=cv2.warpAffine(lab(3,4).astype(np.uint8),np.float32([[-1,0,C[1]+C[3]],[0,1,0]]),(2000,2400))>0
    V=new(); gi=lambda cc_:np.clip((g/u+cc_).astype(int),0,1999); top_=c['city']; full=lambda m,y:m[y*4+2]
    fr=span(rows(F4|G4,C[0],1),5); sr=span(rows(S1|S3,C[1],1),5)
    for y in range(N):
        if not(fr[2][y] and sr[2][y]): continue
        fz=F4[y*4+2][gi(C[0])]; bz=G4[y*4+2][gi(C[0])]; s1=S1[y*4+2][gi(C[1])]; s3=S3[y*4+2][gi(C[1])]; E_=new()[:1]; se(E_,0,fr[0][y]-.004,fr[1][y]+.004,sr[0][y]-.004,sr[1][y]+.004,2.4); Z_=g[:,None]>sr[0][y]*.5+sr[1][y]*.5; X_=g[None,:]>0
        inF=np.where(Z_,fz[None,:],bz[None,:]) if y*4<c.get('citysplit',150) else np.ones((2*W,2*W),bool); inS=np.where(X_,s3[:,None],s1[:,None]) 
        if y*4>=c.get('citysplit',150): inS=np.where(X_,s3[:,None],s1[:,None])
        V[y]=E_[0]*(inF&inS)
    cs=c.get('cell',5); rg=np.random.default_rng(4); n_=2*W//cs; Vb=np.zeros_like(V); O=V[:,:n_*cs,:n_*cs].reshape(N,n_,cs,n_,cs).mean((2,4)); 
    for a_ in range(n_):
        for b_ in range(n_):
            r_=np.where(O[:,a_,b_]>.45)[0]
            if len(r_)>2: y0_=r_[0]+int(rg.integers(0,4))*(r_[0]>8); Vb[y0_:r_[-1]+3,a_*cs:(a_+1)*cs,b_*cs:(b_+1)*cs]=1
    V=Vb
    put('city',V,l=(4,),s=(.55,.55,.55))
# 腕：奥行きは横の絵から
for n,l,sv in(('armR',5,1),('armL',6,3)):
    m=biggest(clean(lab(0,l),5),.2); m2=m.copy()
    r=np.where(m.any(1))[0]; y0=r.min(); 
    for y in range(y0,min(y0+c.get('ov',170),2400)): # 肩の付け根を体の中へ伸ばす
        q=np.where(m[y])[0]; e=int(c.get('ovw',46)*(1-(y-y0)/c.get('ov',170))**.5)
        if l==5: m2[y,q.max():q.max()+e]=True
        else: m2[y,q.min()-e:q.min()]=True
    fr=rows(m2,C[0],1); si=rows(biggest(clean(lab(sv,l),5),.2),C[sv],1 if sv==1 else -1); a,b,o=span(si,2.5); V=new()
    for y in range(N):
        for xa,xb in fr[y]:
            w=(xb-xa)/2; lo,hi=a[y],b[y]
            if len(fr[y])>1 and not c.get('sleeve'): q=.9*w+.004; cz=(lo+hi)/2; lo,hi=cz-q,cz+q
            d=min((hi-lo)/2,1.7*w+.012); cz=(lo+hi)/2; cp=c.get('capr',110); t_=np.clip((y*4-y0+6)/cp,.02,1); d*=(1-(1-t_)**2)**.5; se(V,y,xa,xb,cz-d,cz+d,2.2)
    put(n,V,l=(l,))
for n,s_ in c.get('palms',{}).items(): # 袖から出た手
    m=clean(lab(0,10),3); m[:,:s_['x'][0]]=False; m[:,s_['x'][1]:]=False; fr=rows(biggest(m,.02),C[0],1); V=new()
    for y in range(N):
        for xa,xb in fr[y]: w=(xb-xa)/2; q=min(.75*w+.004,s_['d']*u); cz=(np.interp(y*4+2,s_['zy'],s_['z'])-C[1])*u; se(V,y,xa,xb,cz-q,cz+q,2.1)
    put(n,V,l=(10,),s=(.7,.7,.7))
# 表で決める筒（脚など）
for n,s in c.get('tubes',{}).items():
    R=np.array(s['R'],float); V=new(); py=yy*4+2; q=[gaussian_filter1d(np.interp(py,R[:,0],R[:,j]),1.5) for j in range(1,5)]
    for y in np.where((py>=R[0,0])&(py<=R[-1,0]))[0]: se(V,y,(q[0][y]-C[0])*u,(q[1][y]-C[0])*u,(q[2][y]-C[1])*u,(q[3][y]-C[1])*u,s.get('P',2.2))
    put(n,V,l=(s['l'],))
# 飾り（耳飾りなど）：正面の幅 × 横の幅。片側しか見えなければ鏡にうつす
if c.get('orn')=='cross':
    mf=biggest(clean(lab(0,4),3),.3); xs=np.where(mf)[1]; xm=(np.median(xs)-C[0])*u; ms=biggest(clean(lab(3,4),3),.3); xs=np.where(ms)[1]; zm_=-(np.median(xs)-C[3])*u; o=[]
    for g_ in(1,-1):
        p,f=plate(mf,lambda a,b,t:((a-C[0])*u*g_,Y(b),zm_+t*u)); o.append((p,orient(p,f))); p,f=plate(ms,lambda a,b,t:((xm+t*u)*g_,Y(b),-(a-C[3])*u)); o.append((p,orient(p,f)))
    n_=0; P_=[];F_=[]
    for p,f in o: P_.append(p); F_.append(f+n_); n_+=len(p)
    XM['orn']=(np.vstack(P_),np.vstack(F_))
elif 'city' in c or 'solid' in c or 'sprig' in c or 'strands' in c: pass
elif (LB[0]==4).any():
    fr=rows(biggest(lab(0,4),.2),C[0],1); si=rows(biggest(lab(1,4),.2),C[1],1); s3_=rows(biggest(lab(3,4),.2),C[3],-1); V=new()
    for y in range(N):
        for xa,xb in fr[y]:
            Z=si[y] or s3_[y]; 
            if Z: se(V,y,xa,xb,Z[0][0],Z[-1][1],2.0)
    if 'mirror4' in c: V=np.maximum(V,V[:,:,::-1] if c['mirror4'][0]==C[0] else 0)
    put('orn',V,l=(4,))
for n,s_ in c.get('solid',{}).items(): # 正面（または後ろ）の輪郭 × 横の輪郭
    fv=s_.get('front',0); fr=rows(biggest(clean(lab(fv,s_['l']),3),.03),C[fv],1 if fv==0 else -1); si=[span(rows(biggest(clean(lab(v,s_['l']),3),.03),C[v],1 if v==1 else -1),s_.get('sm',1.5)) for v in s_.get('side',(1,3))]; V=new()
    if 'hold' in s_: # 正面の絵で見えない下の丸みを、横の絵の深さまで続ける
        l_=max(y for y in range(N) if fr[y]); e_=s_['hold']//4
        for y in range(l_+1,e_+1): k_=1-.35*((y-l_)/(e_-l_))**2; fr[y]=[((a+b)/2-(b-a)/2*k_,(a+b)/2+(b-a)/2*k_) for a,b in fr[l_]]
    for y in range(N):
        z_=[(q[0][y],q[1][y]) for q in si if q[2][y]]
        if not z_: continue
        for xa,xb in fr[y]: se(V,y,xa,xb,np.mean([a for a,_ in z_]),np.mean([b for _,b in z_]),s_.get('P',2.1))
    put(n,V,l=(s_['l'],),s=s_.get('blur',(1,1,1)))
for pn_,(pl_,sps_) in ({'pine':(4,c['sprig'])} if 'sprig' in c else {}|c.get('strands',{})).items(): # 枝：点をつないだ、ふさふさの筒
    rg=np.random.default_rng(7); ns=gaussian_filter(rg.normal(size=(N,2*W,2*W)).astype(np.float32),(1.0,.8,.8)); ns/=ns.std(); V=new(); GY=(np.arange(N)*4+2.)[:,None,None]; GX=(g/u+C[0])[None,None,:]; GZ=(g/u+C[1])[None,:,None]
    for sp in sps_:
        Q=np.array(sp['p'],float); rs0_=np.array(sp.get('rs',[1]*len(Q)),float)
        if sp.get('sm') and len(Q)>2: tt_=np.linspace(0,len(Q)-1,(len(Q)-1)*4+1); Q=CubicSpline(np.arange(len(Q)),Q)(tt_); rs0_=np.interp(tt_,np.arange(len(rs0_)),rs0_)
        ry_,rh_=sp['r']; am=sp.get('n',.16); lo=int(max(0,(Q[:,1].min()-ry_*1.6)//4)); hi=int(min(N,(Q[:,1].max()+ry_*1.6)//4+1)); xi=np.where(np.abs(GX[0,0]-Q[:,0].mean())<np.ptp(Q[:,0])/2+rh_*1.6)[0]; zi=np.where(np.abs(GZ[0,:,0]-Q[:,2].mean())<np.ptp(Q[:,2])/2+rh_*1.6)[0]; sl=np.s_[lo:hi,zi[0]:zi[-1]+1,xi[0]:xi[-1]+1]; gy,gz,gx=np.broadcast_arrays(GY[lo:hi],GZ[:,zi[0]:zi[-1]+1],GX[:,:,xi[0]:xi[-1]+1]); rs=rs0_; best=np.full(gy.shape,9.)
        for a_,b_,s0_,s1_ in zip(Q[:-1],Q[1:],rs[:-1],rs[1:]):
            d_=b_-a_; t_=np.clip(((gx-a_[0])*d_[0]+(gy-a_[1])*d_[1]+(gz-a_[2])*d_[2])/(d_@d_),0,1); dy_=(gy-a_[1]-t_*d_[1])/ry_; dh_=np.hypot(gx-a_[0]-t_*d_[0],gz-a_[2]-t_*d_[2])/rh_; best=np.minimum(best,np.hypot(dy_,dh_)/(s0_+(s1_-s0_)*t_))
        V[sl]=np.maximum(V[sl],np.clip((1+am*ns[sl]-best)*min(ry_,rh_)/4*.7+.5,0,1))
    put(pn_,V,l=(pl_,),s=(.6,.6,.6))
for n,L_ in c.get('charms',{}).items(): # 絵の形の薄い飾り（耳飾り、房）
    P_,F_,n_=[],[],0
    for q in L_:
        v_=q['v']; m=lab(v_,q.get('l',4)); mm=np.zeros(m.shape,bool); x0,y0,x1,y1=q['box']; mm[y0:y1,x0:x1]=m[y0:y1,x0:x1]; mm=biggest(clean(mm,3),.05)
        for at_ in q['at']:
            if v_ in(1,3): f_=(lambda a,b,t:((at_-C[0])*u+t*u,Y(b),(a-C[1])*u if v_==1 else -(a-C[3])*u))
            else: f_=(lambda a,b,t:((a-C[0])*u if v_==0 else -(a-C[2])*u,Y(b),(at_-C[1])*u+t*u))
            p,f=plate(mm,f_,q.get('th',2.5)); f=orient(p,f); P_.append(p); F_.append(f+n_); n_+=len(p)
    XM[n]=(np.vstack(P_),np.vstack(F_))
if 'glasses' in c: # 眼鏡：正面の絵の形の板と、耳へ伸びるつる
    q=c['glasses']; fz_=lambda a,b:(q['z']-C[1]-q['bend']*((a-q['cx'])/115)**2+(q['cy']-b)*q['tilt'])*u; P_,F_,n_=[],[],0; K_=44
    for x_,y_,r_ in q['discs']: # レンズ：ふちまで丸い、薄い円
        t_=np.arange(K_)*2*np.pi/K_; cx_=x_+r_*np.cos(t_); cy_=y_+r_*np.sin(t_); zz_=np.array([fz_(a,b) for a,b in zip(cx_,cy_)]); fr_=lambda k_,dz:np.stack([(x_+(cx_-x_)*k_-C[0])*u,Y(y_+(cy_-y_)*k_),zz_*k_+fz_(x_,y_)*(1-k_)+dz*u],1); R4=[fr_(1,-2),fr_(1,2),fr_(.88,3),fr_(.84,1.2)]; b_=np.vstack(R4+[[((x_-C[0])*u,Y(y_),fz_(x_,y_)+2.5*u)],[((x_-C[0])*u,Y(y_),fz_(x_,y_)-2*u)]]); f_=[]
        for a in range(K_):
            e_=(a+1)%K_
            for k_ in range(3): f_+=[(k_*K_+a,k_*K_+e_,(k_+1)*K_+e_),(k_*K_+a,(k_+1)*K_+e_,(k_+1)*K_+a)]
            f_+=[(3*K_+a,3*K_+e_,4*K_),(e_,a,4*K_+1)]
        P_.append(b_); F_.append(orient(b_,np.array(f_))+n_); n_+=len(b_)
    def bar(p0,p1,w_,t_): # p は絵の (x,y,z m)
        global n_
        b_=np.array([((p[0]-C[0])*u+(a*w_*u if abs(p0[2]-p1[2])>1e-3 else 0),Y(p[1])+b*t_*u,p[2]+(0 if abs(p0[2]-p1[2])>1e-3 else a*w_*u)) for p in(p0,p1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]); f_=np.array([(i,(i+1)%4,4+(i+1)%4) for i in range(4)]+[(i,4+(i+1)%4,4+i) for i in range(4)]+[(0,2,1),(0,3,2),(4,5,6),(4,6,7)]); P_.append(b_); F_.append(orient(b_,f_)+n_); n_+=8
    for x0_,x1_,y_ in q['bridge']: bar((x0_,y_,fz_(x0_,y_)),(x1_,y_,fz_(x1_,y_)),2,q.get('bt',4.5))
    for x_,s_ in q['arms']: bar((x_,q['ay'],fz_(x_,q['ay'])),(x_,q['ay'],(q['az']-C[1])*u),1.8,3.6)
    XM['specs']=(np.vstack(P_),np.vstack(F_))
if c.get('headmesh'): XM['hair']=XH_
def mesh(name,lev=.42):
    V=fin(np.pad(PT[name]['V'],((8,8),(0,0),(0,0))),PT[name].get('s',(2.0,1.1,1.1) if name in('core','hair') else (1.4,1,1))); v,f,_,_=marching_cubes(np.pad(V,1),lev); v-=[9,1,1]; p=np.stack([(v[:,2]-W+.5)*h,T-(v[:,0]+.5)*h,(v[:,1]-W+.5)*h],1); f=f[:,::-1]; n=vnorm(p,f)
    vol=(p[f[:,0]]*np.cross(p[f[:,1]],p[f[:,2]])).sum(); f=f if vol>0 else f[:,::-1]; return p,f
# 絵で手前に見えている物を隠している分を、くり抜く
def carve(name,lb_,views,inner,eps=.004):
    V=PT[name]['V']; P=np.vstack([p for p,_ in inner]); o=0; F=[]
    for p,f in inner: F.append(f+o); o+=len(p)
    F=np.vstack(F); X,Z=np.meshgrid(g,g)   # [z,x]
    for v in views:
        if v==0 and TWP is not None: # 顔が横を向いた絵からくり抜く
            zb=tris(twist(P),F,0,4); m=np.isin(cv2.resize(LB[0],(500,600),interpolation=cv2.INTER_NEAREST),lb_); yw=T-(np.arange(N)+.5)*h
            for y in range(N):
                G=np.stack([X,np.full(X.shape,yw[y]),Z],-1); Gt=twist(G); ci=np.clip(np.round((Gt[...,0]/u+C[0])/4-.5).astype(int),0,499); d=zb[y][ci]; hit=m[y][ci]&(d>-1)&(Gt[...,2]>d-eps); V[y][hit]=0
            continue
        zb=tris(P,F,v,4); m=np.isin(cv2.resize(LB[v],(500,600),interpolation=cv2.INTER_NEAREST),lb_)
        cx=(g/u*(1 if v in(0,1) else -1)+C[v])/4; ci=np.clip(np.round(cx-.5).astype(int),0,499)
        ax=X if v in(1,3) else Z; dep=(ax if v in(0,3) else -ax)   # 視点へ近いほど大きい
        for y in range(N):
            mm=m[y][ci]; d=zb[y][ci]; 
            if not mm.any(): continue
            hit=mm&(d>-1); 
            if v in(0,2): V[y][:,hit]=np.where(dep[:,hit]>d[hit][None]-eps,0,V[y][:,hit])
            else: V[y][hit]=np.where(dep[hit]>d[hit][:,None]-eps,0,V[y][hit])
head=(HV,HF) if not c.get('nohead') else None
if c.get('nohead'): HV,HF=mesh('helm'); PT.pop('helm'); EYE=None
for n in ('hair',)+tuple(c.get('facecarve',())) if not c.get('nohead') else ():
    if n in PT:
        V0_=PT[n]['V'].copy(); carve(n,c.get('carvel',(1,4)),(0,1,3),[head],c.get('eps',.003))
        if 'carvez' in c: bk=g<c['carvez']; PT[n]['V'][:,bk]=V0_[:,bk]
if 'city' in c: carve('hair',(4,),(0,1,2,3),[head],-.004)
for n,l,vs,inn in c.get('carve',[]): carve(n,(l,),vs,[mesh(i) for i in inn])
if c.get('fuse'): # 胴と足を一枚の皮につなぐ。つけ根のまわりだけ上下になじませ、左右の足の間はくっつけない
    R_,L_=PT.pop('legR')['V'],PT.pop('legL')['V']; Co=PT['core']['V']; cut=int((AU['top']+16)/4); gap=np.clip(np.minimum(gaussian_filter(R_,(0,1.5,1.5)),gaussian_filter(L_,(0,1.5,1.5)))*6,0,1); gap[:cut]=0; Vf=np.maximum(Co,np.maximum(R_,L_))*(1-gap); Sv=gaussian_filter(Vf,(c['fuse'],2,2)); kf=np.exp(-((np.arange(len(Vf))*4-AU['top']+20)/75.)**4)[:,None,None]; PT['core']['V']=Vf*(1-kf)+Sv*kf*(1-gap)
M={n:mesh(n) for n in PT}; m=HV[:,1]>Y(c['cut']+c.get('headin',60)); f=HF[m[HF].all(1)] if not c.get('nohead') else HF; hv,hf,_=compact(HV,f); M['head']=(hv,hf); [(M.__setitem__(n,q),PT.__setitem__(n,dict(l=(9 if n=='specs' else 4,)))) for n,q in XM.items()]; PT['head']=dict(l=(1,)); print({n:(len(p),len(f)) for n,(p,f) in M.items()})
import pickle; pickle.dump(dict(M=M,PTl={n:PT[n]['l'] for n in PT},V={n:PT[n]['V'] for n in PT if 'V' in PT[n]},C=C,TW=TWP,EYE=EYE,za=za,zb=zb,g=g),open(D+f'vol_{k}.pkl','wb'))
if 'sticks' in c: # 細い棒（アンテナなど）
    P_,F_=[],[]
    for x_,z_,y0_,y1_ in c['sticks']:
        r_=c.get('stickr',2.3)*u; X_=(x_-C[0])*u; Z_=(z_-C[1])*u; k_=len(P_)*8; P_.append([(X_+a*r_*t_,Y(yy_),Z_+b*r_*t_) for yy_,t_ in((y1_,1),(y0_,.55)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]); F_+=[(k_+i,k_+(i+1)%4,k_+4+(i+1)%4) for i in range(4)]+[(k_+i,k_+4+(i+1)%4,k_+4+i) for i in range(4)]+[(k_+4,k_+6,k_+5),(k_+4,k_+7,k_+6)]
    p=np.array(P_,float).reshape(-1,3); f=np.array(F_); f=orient(p,f); M['ant']=(p,f); PT['ant']=dict(l=(4,))
if 'vol' in sys.argv:
    from view3 import show; cl=dict(head=(150,175,215),hair=(200,120,60),core=(110,170,110),armR=(200,200,90),armL=(200,90,200),orn=(90,200,240)); show([(p,f,cl.get(n,(120,140,200))) for n,(p,f) in M.items()],S+'ev/P.jpg')
