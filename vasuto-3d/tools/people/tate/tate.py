# 断面表から体を起こし、骨の重みを付け、三方の絵を写して、ゲームの形へ書き出す: python tate.py 番号 [出力先]
import sys,json,zlib,time; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/n9'); from ko import *; from zu import Z; from fusa import Kami,iro,holes,ito; import fast_simplification as fs,xatlas; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter,gaussian_filter1d; from scipy.spatial import cKDTree; from PIL import Image
t0=time.time(); k=sys.argv[1]; c=Z[k]; T=1.72; u=T/1200; h=.004; NY=436; W=126 if k!="5" else 140; cz=c['cz']; X=lambda x:(np.asarray(x,float)-500)*u; Y=lambda y:(1200-np.asarray(y,float))*u; ZZ=lambda s:(cz-np.asarray(s,float))*u; ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
gx=(np.arange(-W,W)+.5)*h; gz=gx; gy=(np.arange(NY)+.5)*h; py=1200-gy/u; new=lambda:np.zeros((NY,2*W,2*W),np.float32); GX,GZ=gx[None,:],gz[:,None]
def ell(x0,x1,z0,z1,P):
    w=(x1-x0)/2; d=(z1-z0)/2
    if w<.002 or d<.002: return np.zeros((2*W,2*W),np.float32)
    q=(np.abs((GX-(x0+x1)/2)/w)**P+np.abs((GZ-(z0+z1)/2)/d)**P)**(1/P); return np.clip((1-q)*min(w,d)/h+.5,0,1)
def table(s):
    R=np.array(s['R'],float); V=new(); P=s.get('P',2.25); cols=[gaussian_filter1d(np.interp(py,R[:,0],R[:,j]),1.2) for j in range(1,5)]
    for i in np.where((py>=R[0,0]-1)&(py<=R[-1,0]+1))[0]:
        x0,x1,zf,zb=cols[0][i],cols[1][i],cols[2][i],cols[3][i]; f=1.
        if 'cap' in s: t=np.clip((py[i]-R[0,0]+3)/s['cap'],.03,1); f=(1-(1-t)**2)**.5
        m=(zf+zb)/2; mx=(x0+x1)/2; hd_f=s.get('hida'); fx=1-(1-f)*s.get('capx',0); a=ell(X(mx+(x0-mx)*fx),X(mx+(x1-mx)*fx),ZZ(m+(zb-m)*f),ZZ(m-(m-zf)*f),P)
        if hd_f: # 裾のひだ。下へ行くほど深く、少しねじれて落ちる
            dp=np.clip((py[i]-600)/480,0,1)**1.3; A_=np.arctan2(GX-X(mx),GZ-ZZ(m)); w_=.5+.5*np.sin(A_*hd_f[0]+dp*1.1+.8*np.sin(A_*3+1)); w_=w_*(1-.8*np.exp(-((A_-.30)/.30)**2)); k_=1-hd_f[1]*dp*w_; a=ell(X(mx+(x0-mx)*fx),X(mx+(x1-mx)*fx),ZZ(m+(zb-m)*f),ZZ(m-(m-zf)*f),P); rx_,rz_=(x1-x0)/2*u,(zb-zf)/2*u; q_=(np.abs((GX-X(mx))/rx_/k_)**P+np.abs((GZ-ZZ(m))/rz_/k_)**P)**(1/P); a=np.clip((1-q_)*min(rx_,rz_)/h+.5,0,1)
        if s.get('shell'): th=.011; b=ell(X(x0)+th,X(x1)-th,ZZ(zb)+th,ZZ(zf)-th,P); a=np.minimum(a,1-b)
        if s.get('back'): a=a*np.clip((ZZ(s['from_'])-GZ)/h+.5,0,1)
        if 'hemB' in s:
            hb=np.interp(-gx/u+500,*np.array(s['hemB'],float).T); hf=np.interp(gx/u+500,*np.array(s.get('hemF',s['hemB']),float).T); mz=(ZZ(zf)+ZZ(zb))/2; hm=np.where(GZ>mz,hf[None],hb[None]); tz=np.clip((GZ-ZZ(zb))/(ZZ(zf)-ZZ(zb)),0,1); a=a*np.clip((hm-s.get('slant',0)*tz**2-py[i])*u/h+.5,0,1)
        V[i]=np.maximum(V[i],a)
    return V
def path(s):
    Q=np.array(s['path'],float); NS=170 if s.get('flat') else 60; t=np.linspace(0,len(Q)-1,NS); Q=np.stack([gaussian_filter1d(np.interp(t,np.arange(len(Q)),Q[:,j]),2.*NS/60,mode='nearest') for j in range(5)],1); V=new(); rg=np.random.default_rng(3); ns=gaussian_filter(rg.normal(size=(1,2*W,2*W)).astype(np.float32),(0,1.3,1.3)); ns=ns/ns.std()*.10
    for x,y,z,rx,rz in Q:
        a,b=rx*u,rz*u; c0=Y(y); i0,i1=int(max(0,(c0-a)/h)),int(min(NY,(c0+a)/h+2))
        q=np.sqrt(((GX-X(x))/a)[None]**2+((GZ-ZZ(z))/b)[None]**2+((gy[i0:i1]-c0)/max(b,a*.6))[:,None,None]**2)+(ns if not s.get('flat') else 0); V[i0:i1]=np.maximum(V[i0:i1],np.clip((1-q)*min(a,b)/h+.5,0,1))
    return V
VV={}
def kami_iro(): # 髪の色の所だけ（毛のすき間の紙を抜く）
    i_=cv2.resize(cv2.imread(f'../sr/I{k}_f.png')[160:4960],(2000,2400),interpolation=cv2.INTER_AREA).astype(int); q_=((i_[...,0]>i_[...,2]+7)&(i_.max(2)<222))|(i_.max(2)<110); q_=cv2.morphologyEx(q_.astype(np.uint8)*255,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); return cv2.resize(q_,(1000,1200),interpolation=cv2.INTER_AREA)>105
for n,s in c['parts'].items(): VV[n]=path(s) if 'path' in s else np.zeros((1,1,1),np.float32) if 'ita' in s or 'hane' in s else table(s)
# 設定画の輪郭で彫る。筒を少しふくらませてから、前と横の絵の外へ出た所を落とす。肩のなだらかさ、髪と裾の先は、絵の形になる
from scipy.ndimage import maximum_filter,distance_transform_edt
def sil(v):
    a=cv2.imread(f'c{k}_{v}.png',-1)[...,3]; m=(a>110).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); nb,lb,st,_=cv2.connectedComponentsWithStats(m); return np.isin(lb,[i for i in range(1,nb) if st[i,4]>400])
def soto(m): return (distance_transform_edt(m)-distance_transform_edt(~m)).astype(np.float32)*u/h # 内がプラス、単位はます目
def utsu(m,cols): return cv2.remap(m,np.repeat(np.asarray(cols,np.float32)[None],NY,0),np.repeat(np.asarray(py,np.float32)[:,None],len(cols),1),cv2.INTER_LINEAR,borderValue=-20.)
def fukura(V,r,sg):
    m=V>=.5; bb=[(max(0,a[0]-9),a[-1]+10) for a in(np.where(m.any(axis=t_))[0] for t_ in((1,2),(0,2),(0,1)))]; sl=tuple(slice(*b) for b in bb); q=m[sl]
    w=np.minimum(distance_transform_edt(q),9)-np.minimum(distance_transform_edt(~q),9); o=np.zeros_like(V); o[sl]=np.clip(gaussian_filter(w.astype(np.float32),sg)+r,0,1); return o
HORU=dict(hair=3,tail=3,armR=2,armL=2,core=2,coat=2,cape=2,scarf=2,tunic=2,legR=1,legL=1)
if c.get('horu',1):
    sf,sb,ss_=sil('f'),sil('b')[:,::-1],sil('s'); xs=gx/u+500; zs=cz-gz/u; Ff=utsu(soto(sf),xs); Fb=utsu(soto(sb),xs); Fs=utsu(soto(ss_),zs)
    for n in HORU:
        if n not in VV or n in c.get('horanai',()): continue
        if n+'' in c.get('kata',{}): # 白い袖のように切り抜きが欠ける絵は、肩の線を手で決めて落とす
            K_=np.array(c['kata'][n],float); VV[n]=VV[n]*np.clip((np.interp(xs,K_[:,0],K_[:,1])[None]*-1+py[:,None])*u/h+.5,0,1)[:,None,:]; continue
        r_=HORU[n]; b_=fukura(VV[n],r_,1.6 if n in('hair','tail') else 1.)
        Fs_=Fs
        if n in c.get('yokoume',{}): # 横の絵の裾の破れ目が、後ろの布まで穴にしてしまうのをふさぐ
            y0_,y1_,z1_,*z0_=c['yokoume'][n]; s2=ss_.copy(); s2[y0_:y1_,(z0_ or [600])[0]:z1_]=True; Fs_=utsu(soto(s2),zs)
        fr=Ff if n in('armR','armL') else np.maximum(Ff,Fb)
        if n in c.get('maeume',{}): y0_,y1_,x0_,x1_=c['maeume'][n]; s2=sf.copy(); s2[y0_:y1_,x0_:x1_]=True; fr=np.maximum(fr,utsu(soto(s2),xs)) # 前の絵の裾の破れ目が、横へ抜けて輪切りになるのをふさぐ
        cut=np.clip(fr+.5,0,1)[:,None,:]*(np.clip(Fs_+.5,0,1)[:,:,None] if n not in('armR','armL') and n not in c.get('yokonashi',()) else 1.); VV[n]=b_*cut
for n,p_ in c['parts'].items(): # 小物：設定画の輪郭のまま切り抜いて、厚みを付ける
    if 'ita' in p_:
        m_=cv2.fillPoly(np.zeros((1200,1000),np.uint8),[np.array(p_['ita'],np.int32)],1)>0; m_&=cv2.imread(f'c{k}_f.png',-1)[...,3]>120; m_&=kami_iro() if 'iro' in p_ else True; nb_,lb_,st_,_=cv2.connectedComponentsWithStats(m_.astype(np.uint8)); m_=np.isin(lb_,[i for i in range(1,nb_) if st_[i,4]>60]); a_=np.clip(utsu(soto(m_),gx/u+500)+.7,0,1); r_=np.clip(np.sqrt(np.maximum(distance_transform_edt(m_),.1))*.30,.35,1); r_=cv2.remap(cv2.GaussianBlur(r_.astype(np.float32),(0,0),2),np.repeat(np.asarray(gx/u+500,np.float32)[None],NY,0),np.repeat(np.asarray(py,np.float32)[:,None],2*W,1),1)
        d_=np.abs(cz-gz/u-p_['z']); VV[n]=np.minimum(a_[:,None,:],np.clip((p_['d']*r_[:,None,:]-d_[None,:,None])*u/h+.5,0,1)).astype(np.float32)
for n,p_ in c['parts'].items(): # 羽：輪郭の形の、ふっくらした布。外へいくほど後ろへそる
    if 'hane' in p_:
        from yoi5 import HANE,marume
        m_=np.zeros((2400,2000),np.uint8); cv2.fillPoly(m_,[(marume(HANE[n])*2).astype(np.int32)],1); d_=(distance_transform_edt(m_)-distance_transform_edt(1-m_))[::2,::2].astype(np.float32)*.5*u/h; D_=utsu(d_,gx/u+500); th_=p_['d']*u/h*np.sqrt(np.clip(D_*h/u/22,0,1))+.55; xs_=np.abs(gx/u); r_=np.hypot(xs_[None],py[:,None]-458); zc_=p_['z']+p_['sori']*(r_/100)**2*16+p_.get('nami',2.)*np.cos(np.arctan2(py[:,None]-458,xs_[None])*17)*np.clip(r_/90,0,1); VV[n]=np.minimum(np.clip(D_+.5,0,1)[:,None,:],np.clip(th_[:,None,:]-np.abs(gz[None,:,None]-ZZ(zc_)[:,None,:])/h+.5,0,1)).astype(np.float32)
for n,K_ in c.get('eri',{}).items(): K_=np.array(K_,float); VV[n]=VV[n]*np.maximum(np.clip((py[:,None]-np.interp(gx/u+500,K_[:,0],K_[:,1])[None])*u/h+.5,0,1)[:,None,:],np.clip((ZZ(cz-16)-gz)/h+.5,0,1)[None,:,None]) # えりの上の線
# 髪は、顔の前を開ける
F_=np.array(c['parts']['hair']['face'],float); H=c['head']; V=VV['hair']
for i in np.where((py>=F_[0,0])&(py<=F_[-1,0]+30))[0]: a,b=[np.interp(py[i],F_[:,0],F_[:,j]) for j in(1,2)]; hi=c.get('hiro',0)*float(ss(H['eye']-34,H['eye']+6,py[i])); a,b=a-hi,b+hi; tp=c.get('taper',0)*np.clip(GZ-ZZ(H['nose']+62),0,1)*ss(F_[1,0]-4,F_[2,0]+6,py[i]); V[i]*=1-np.clip(1-(np.maximum(X(a)-tp-GX,GX-X(b)-tp)/h+.5),0,1)*np.clip((GZ-ZZ(H['nose']+62))/h+.5,0,1)
def mesh(V,s):
    p,f,_,_=marching_cubes(gaussian_filter(np.pad(V,1),s),.5); p=p[:,[2,0,1]]-1; f=f[:,::-1]; P=np.stack([(p[:,0]-W+.5)*h,(p[:,1]+.5)*h,(p[:,2]-W+.5)*h],1); n=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); 
    return P,(f if (P[f[:,0]]*n).sum()>0 else f[:,::-1])
TG=dict(core=7000,hair=4200,tail=2600,coat=5000,cape=5000,tunic=3500,sword=900,saya=700,pole=300,rib=600,rib2=500,rib3=500,kanzashi=250,lampB=400,bag=600,skirt=5000,scarf=2600,armR=2400,armL=2600,legR=2400,legL=2400,pack=2200,lamp=500,lamp2=400,neck=600,tailB=900,tailC=900,tail2=900,tail3=1500,kenR=900,fudeR=300,tabaL=700,dronL=900,puraL=250,obi=500,obi1=900,obi2=900,obi3=700,obi4=700,obi5=600,obi6=600); M={}
for n,V in VV.items(): p,f=mesh(V,.55 if c['parts'][n].get('shell') or n in('hana','tail','lamp','lamp2','pole','rib','rib2','rib3','kanzashi','saya','sword','kenR','fudeR','puraL') or n[:3] in('kan','dan') else .9); q,g=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_count=min(TG.get(n,2000),len(f)-10),agg=4); M[n]=(q.astype(float),np.asarray(g),p,vnorm(p,f))
# 頭：正面と横の目印に合わせる
t=np.load(D+f"tpl_{c['tpl']}.npz"); L=t['l']; v=t['v']; ey=(L[[33,133,362,263],1]).mean(); ch=L[152,1]; ex=(L[[33,133,362,263],0]).mean(); s_=(H['chin']-H['eye'])*u/(ey-ch); nz=v[np.abs(v[:,0]-ex)<.01][:,2].max(); p=np.vstack([v,t['ve']]); f=np.vstack([t['f'],t['fe']+len(v)])
for q_ in holes(t['f']): # 口の切れ目をふさぐ
    if v[q_][:,2].mean()>.08: p=np.vstack([p,v[q_].mean(0)-[0,0,.001]]); f=np.vstack([f,[(q_[i],q_[(i+1)%len(q_)],len(p)-1) for i in range(len(q_))]])
hw=c['parts']['hair']
wx=H.get('w',1.); wx=wx if 'wc' not in H else H['wc']+(wx-H['wc'])*ss(H['chin']-H['eye']+2,8,(ey-p[:,1])*s_/u)
p=np.stack([(p[:,0]-ex)*s_*wx+X(H['cx']),(p[:,1]-ey)*s_+Y(H['eye']),(p[:,2]-nz)*s_+ZZ(H['nose'])],1); ok_=p[f][:,:,1].min(1)>Y(H['chin']+34); f=f[ok_]; f=f if (p[f[:,0]]*0+1).sum()==0 else f; p,f,_=compact(p,f)
if 'kao' in c: # くちびるの小さなすき間の、奥をふさぐ
    ym=float(Y(H['eye']+c.get('kuchi',41))); xm=float(X(H['cx'])); a_=np.stack(np.meshgrid(np.linspace(-15,15,9)*u*1.1+xm,np.linspace(8,-8,5)*u+ym),-1).reshape(-1,2); near=np.array([(lambda q:np.percentile(q,70) if len(q) else np.nan)(p[(np.hypot(p[:,0]-x,p[:,1]-y)<.008)&(p[:,2]>ZZ(H['nose'])-.06)][:,2]) for x,y in a_]); near=np.where(np.isnan(near),np.nanmin(near),near)-.0035; b0=len(p); p=np.vstack([p,np.c_[a_,near]]); f=np.vstack([f,[t for j in range(4) for i in range(8) for t in((b0+j*9+i,b0+j*9+9+i,b0+j*9+i+1),(b0+j*9+i+1,b0+j*9+9+i,b0+j*9+10+i))]])
n0=vnorm(p,f)
if 'kao' in c: # 絵の顔には、鼻や口の細かな陰を落とさない。まるい面の向きへ寄せる
    rm=np.stack([(p[:,0]-X(H['cx']))/H.get('w',1.),(p[:,1]-float(Y(H['eye']+16)))*.8,p[:,2]-(ZZ(H['nose'])-.095)],1); rm/=np.linalg.norm(rm,axis=1,keepdims=True); kf=(.86*ss(-.02,.35,rm[:,2])*ss(H['chin']+12,H['chin']-2,1200-p[:,1]/u))[:,None]; n0=n0*(1-kf)+rm*kf; n0/=np.linalg.norm(n0,axis=1,keepdims=True)
q,g=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_count=5200,agg=3); M['head']=(q.astype(float),np.asarray(g),p,n0)
KA=None; KM=None
if c.get('kiri'): # 設定画から切り抜いた髪の面。下の殻は小さく暗くして、すき間からのぞく影にする
    from kamen import men
    hp_,hf_=mesh(VV['hair'],.9); a_=np.vstack([hp_,M['head'][2]]); b_=np.vstack([hf_,f+len(hp_)]); hc_=float(np.mean([(r_[3]+r_[4])/2 for r_ in c['parts']['hair']['R'][2:]]))
    kv,kf_,kt_,kn_,ky_=men(f'kami{k}.png',np.stack([a_[:,0]/u+500,1200-a_[:,1]/u,cz-a_[:,2]/u],1),b_,H['cx'],hc_,H['eye'],cz0=cz,**c['kiri']); KM=(np.stack([X(kv[:,0]),Y(kv[:,1]),ZZ(kv[:,2])],1),kf_,kt_,kn_); print('髪の面',len(kf_))
    q_,g_,hp2,hn2=M['hair']; sx_=float(X(H['cx'])); kr_=c.get('kara',.94); sy_,sz_=float(Y(H['eye'])),float(ZZ(hc_)); r_=lambda p,n:np.c_[sx_+(p[:,0]-sx_)*kr_-n[:,0]*.010,(p[:,1]-n[:,1]*.012+.012*ss(H['chin']-34,H['chin']+14,1200-p[:,1]/u)-sy_)*(1. if kr_>.9 else .90)+sy_,(p[:,2]-n[:,2]*.010-sz_)*(1. if kr_>.9 else .90)+sz_]; M['hair']=(r_(q_,vnorm(q_,g_)),g_,r_(hp2,hn2),hn2); c.setdefault('sol',{})['hair']=c.get('kage',(74,52,40)); c.pop('fusa',None)
if 'fusa' in c:
    hr=c['parts']['hair']['R']; zc=float(ZZ(np.mean([(r_[3]+r_[4])/2 for r_ in hr[2:]]))); kb=Kami([M['hair'][2],M['head'][2][M['head'][2][:,1]>Y(H['chin'])]],float(X(H['cx'])),zc,Y,u); fv,ff,KA=kb.fusa([q for q in c['fusa'] if abs(q[2])<c.get('mawari',90)])
    if c.get('osa'):
        m_=sf&sb if c['osa']==2 else sf; yb=1200-fv[:,1]/u; xb=fv[:,0]/u+500; cx_=H['cx']; ys_=np.arange(0,int(H['chin'])+60); E_=[]; G_=[]
        for y_ in ys_:
            q_=np.where(m_[y_])[0]; q_=q_[np.abs(q_-cx_)<150]; E_.append((cx_-q_.min()-4,q_.max()-cx_-4) if len(q_) else (20,20)); w_=np.abs(yb-y_)<7; G_.append([np.percentile(np.maximum(sg*(xb[w_]-cx_),0),98) if w_.sum()>9 else 1. for sg in(-1,1)])
        E_,G_=gaussian_filter1d(np.array(E_,float),5,axis=0),gaussian_filter1d(np.array(G_,float),5,axis=0); print('はみ出し',[tuple(np.round(G_[y_]-E_[y_]).astype(int)) for y_ in range(20,len(ys_),30)])
        for j_,sg in((0,-1),(1,1)): g_=np.interp(yb,ys_,np.clip(E_[:,j_]/np.maximum(G_[:,j_],1),.72,1)); z_=sg*(xb-cx_)>0; d_=np.abs(xb-cx_); t_=ss(.35,.95,d_/np.maximum(np.interp(yb,ys_,G_[:,j_]),1)); fv[z_,0]=((cx_+(xb-cx_)*(1-(1-g_)*t_)-500)*u)[z_]
    if 'ke' in c: f2=kb.fusa(c['ke']); ff=np.vstack([ff,f2[1]+len(fv)]); fv=np.vstack([fv,f2[0]]); KA=np.vstack([KA,f2[2]])
    if 'ito' in c: f2=ito(c['ito'],X,Y,ZZ,u); ff=np.vstack([ff,f2[1]+len(fv)]); fv=np.vstack([fv,f2[0]]); KA=np.vstack([KA,f2[2]])
    rn_=np.stack([fv[:,0]-kb.cx,(fv[:,1]-float(Y(H['eye'])))*.55,fv[:,2]-zc],1); rn_/=np.linalg.norm(rn_,axis=1,keepdims=True); vo_=vnorm(fv,ff); rb_=np.full((len(fv),1),.8); ni=60*len(c.get('ito',())); nk=54*len(c.get('ke',())); rb_[len(fv)-ni-nk:]=.45; rb_[len(fv)-ni:]=.06; rn_=rn_*rb_+vo_*(1-rb_); M['kanfusa']=(fv,ff,fv,rn_/np.linalg.norm(rn_,axis=1,keepdims=True)); print('束',len(c['fusa']),'面',len(ff)); c.setdefault('sol',{})['kanfusa']=(0,0,0)
def te(sg,x0,y0,z0): # 指のある手。力を抜いて下げた形。親指は前がわ
    g=.0013; B=[]; q=lambda x,y,z:np.array([float(X(x0+sg*x)),float(Y(y0+y)),float(ZZ(z0+z))])
    def cap(ps,rs):
        for i in range(len(ps)-1): B.append((q(*ps[i]),q(*ps[i+1]),rs[i]*u,rs[i+1]*u))
    cap([(-2,-46,2),(0,0,0)],[12.5,10.5]) # 手首から腕
    TB=[(-15,45,1.),(-5.2,49,1.1),(5,47,1.04),(14.5,41,.84)]
    for z,y,l in TB: cap([(0,2,z*.42),(1.5,y-8,z*.95)],[9.6,8.2]); cap([(1.5,y-6,z*.95),(.5,y+17*l,z*1.10),(-6,y+33*l,z*1.10),(-14,y+45*l,z*1.02)],[6.6,5.9,5.2,4.1])
    cap([(-2,8,-8),(-5,24,-20),(-9,40,-25),(-14,53,-24)],[9.,7.8,6.4,4.8])
    lo=np.min([np.minimum(a,b)-r for a,b,r,_ in B],0)-.006; hi=np.max([np.maximum(a,b)+r for a,b,r,_ in B],0)+.006; ax=[np.arange(l,h_,g) for l,h_ in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32); D_=np.full(G.shape[:3],9.,np.float32); kk_=.0022
    for a,b,r0,r1 in B:
        d=(b-a).astype(np.float32); t=np.clip(((G-a.astype(np.float32))@d)/(d@d),0,1); e=np.linalg.norm(G-(a.astype(np.float32)+t[...,None]*d),axis=-1)-(r0+(r1-r0)*t); h_=np.clip(.5+.5*(e-D_)/kk_,0,1); D_=e*(1-h_)+D_*h_-kk_*h_*(1-h_)
    p,f,_,_=marching_cubes(D_,0.); p=p*g+lo; n=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]); f=f if ((p[f].mean(1)-p.mean(0))*n).sum()>0 else f[:,::-1]; q_,g_=fs.simplify(p.astype(np.float32),f.astype(np.int32),target_count=1500,agg=3); return q_.astype(float),np.asarray(g_),p,vnorm(p,f)
if 'te' in c:
    for s_,sg in(('L',1),('R',-1)): M['te'+s_]=te(sg,500+sg*(c['te'][0]-500),*c['te'][1:3]); c.setdefault('sol',{})['te'+s_]=c['te'][3]
# 骨
J=c['J']; NM=['hips','spine','head','armL','foreL','handL','armR','foreR','handR','legL','shinL','footL','legR','shinR','footR','blade','skirt','hair','saya']; ix={n:i for i,n in enumerate(NM)}; neck,wst,hip,knee,ank=[float(Y(J[a])) for a in('neck','waist','hip','knee','ank')]
bind={'hips':(0,hip+.09,0),'spine':(0,wst,0),'head':(0,neck,-.01),'skirt':(0,hip,-.06),'hair':(0,T-.1,-.08),'saya':(.15,hip+.12,0)}; A={}
for s in 'RL':
    A[s]=np.array([(float(X(a)),float(Y(b))) for a,b in J[s]]); R=np.array(c['parts']['arm'+s]['R'],float)
    for n,(x,y),(_,yp) in zip(('arm','fore','hand'),A[s],J[s]): bind[n+s]=(x,y,float(ZZ((np.interp(yp,R[:,0],R[:,3])+np.interp(yp,R[:,0],R[:,4]))/2)))
    l=J['l'+s]; R=np.array(c['parts']['leg'+s]['R'],float); zq=lambda yp:float(ZZ((np.interp(yp,R[:,0],R[:,3])+np.interp(yp,R[:,0],R[:,4]))/2)); bind['leg'+s]=(float(X(l[0])),hip+.02,zq(J['hip'])*.5); bind['shin'+s]=(float(X(l[1])),knee,zq(J['knee'])); bind['foot'+s]=(float(X(l[2])),ank,zq(J['ank']-20))
bind['blade']=(bind['handR'][0],bind['handR'][1]-.04,bind['handR'][2]+.03)
def weight(n,p):
    x,y,z=p.T; w=np.zeros((len(p),19)); wind=np.zeros(len(p))
    if n!='kanfusa' and (n in('head','hair','kanzashi','hana','bun') or n[:3] in('kan','dan')): a=ss(neck-.04,neck+.02,y) if n=='head' else np.ones(len(p)); w[:,2]=a; w[:,1]=1-a
    elif n=='kanfusa': a=.35+.65*ss(neck-.22,neck-.03,y); w[:,2]=a; w[:,1]=1-a
    elif n in('tail','tail2','tail3','rib','rib2','rib3'): a=ss(neck-.22,neck+.06,y); w[:,2]=.35+.65*a; w[:,1]=.65*(1-a); wind=(1-a)*.5
    elif n in('teL','teR'): w[:,ix['hand'+n[-1]]]=1
    elif n in('armR','armL'):
        s=n[-1]; a=A[s]; d1=a[1]-a[0]; l1=np.linalg.norm(d1); d2=a[2]-a[1]; l2=np.linalg.norm(d2); fw_=c.get('hiji',.05); f1=ss(-fw_,fw_,((p[:,:2]-a[1])@d1)/l1); f2=ss(-.015,.03,((p[:,:2]-a[2])@d2)/l2); sp=(1-ss(-.05,.03,((p[:,:2]-a[0])@d1)/l1))*.55; r=1-sp; w[:,1]=sp; w[:,ix['arm'+s]]=r*(1-f1); w[:,ix['fore'+s]]=r*f1*(1-f2); w[:,ix['hand'+s]]=r*f1*f2
    elif n in('legR','legL'):
        s=n[-1]; kk=1-ss(knee-.07,knee+.07,y); aa=1-ss(ank-.03,ank+.04,y); hh=ss(hip-.05,hip+.06,y)*.6; w[:,0]=hh; w[:,ix['leg'+s]]=(1-hh)*(1-kk); w[:,ix['shin'+s]]=(1-hh)*kk*(1-aa); w[:,ix['foot'+s]]=(1-hh)*kk*aa
    elif n in('coat','cape','tunic','skirt','lamp','bag','saya','tailB','tailC'):
        if n[:-1]=='tail': d=ss(wst+.25,wst-.25,y) if False else 1-ss(wst-.25,wst+.25,y); w[:,1]=1; wind=d*.7
        else: up=ss(hip-.02,wst+.03,y); d=np.clip((hip-y)/.55,0,1); l=ss(-.09,.09,x); q=.42*d; w[:,1]=up*.4; w[:,0]=1-up*.4-q; w[:,ix['legL']]=q*l; w[:,ix['legR']]=q*(1-l); wind=d*(.55 if n not in('lamp','bag','saya') else 0)
    else:
        hd=ss(neck-.02,neck+.05,y)*(.5 if n in('scarf','neck') else 0); lg=1-ss(hip-.10,hip+.04,y); sp=ss(wst-.10,wst+.05,y); l=ss(-.05,.05,x); r=1-hd; w[:,2]=hd; w[:,1]=r*sp; w[:,0]=r*(1-sp)*(1-lg*.7)+0; w[:,ix['legL']]=r*(1-sp)*lg*.7*l; w[:,ix['legR']]=r*(1-sp)*lg*.7*(1-l)
        if n in('kenR','fudeR','tabaL','dronL','puraL'): w[:]=0; w[:,ix['hand'+n[-1]]]=1
        if n in('pack','sword','pole','lamp2'): w[:]=0; w[:,1]=1
    od=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,od,1); return od,ww/ww.sum(1,keepdims=True),wind
for n_ in c.get('dasanai',()): M.pop(n_); c.get('sol',{}).pop(n_,None); c.get('same',{}).pop(n_,None) # 裾の中で見えない足
names=list(M); FI=names.index('kanfusa') if KA is not None else -1; P_,N_,F_,W_,K_,I_,Q_=[],[],[],[],[],[],[]; o=0
for i,n in enumerate(names):
    p,f,hp,hn=M[n]; p,f,_=compact(p,f); od,ww,wi=weight(n,p); wi=.4*np.clip(KA[cKDTree(M[n][0]).query(p)[1],0]-.45,0,1)*(p[:,1]<Y(H['chin']-40)) if n=='kanfusa' else wi; P_.append(p); N_.append(hn[cKDTree(hp).query(p)[1]]); F_.append(f+o); W_.append(ww); K_.append(od); I_.append(wi); Q_.append(np.full(len(p),i)); o+=len(p)
P,N,F,Wt,K,wind,part=np.vstack(P_),np.vstack(N_),np.vstack(F_),np.vstack(W_),np.vstack(K_),np.concatenate(I_),np.concatenate(Q_)
for n_ in('core','neck','coat'): # 胴のいちばん上のふちは、上向きに光らせない
    if n_ in names and n_ in c['parts'] and 'R' in c['parts'][n_]: z_=part==names.index(n_); t_=np.array(ss(26,10,1200-P[z_,1]/u-c['parts'][n_]['R'][0][0]))[:,None]; q_=N[z_]*np.array([1,.05,1]); q_/=np.linalg.norm(q_,axis=1,keepdims=True)+1e-6; q_=N[z_]*(1-t_)+q_*t_; N[z_]=q_/(np.linalg.norm(q_,axis=1,keepdims=True)+1e-9)
if c.get('kata_n'): # 肩：腕と胴のさかいを光らせず、ひとつづきの丸みに見せる
    for s_,sg in(('L',1),('R',-1)):
        z_=part==names.index('arm'+s_); R0=c['parts']['arm'+s_]['R']; y_=1200-P[z_,1]/u; x_=sg*(P[z_,0]/u-(c['kata_n']-500)*sg); t_=(ss(R0[0][0]+105,R0[0][0]+30,y_)*ss(64,8,x_))[:,None]; q_=N[z_]*np.array([.12,.35,1])+np.c_[np.full(len(y_),sg*.32),np.full(len(y_),.12),np.zeros(len(y_))]; q_/=np.linalg.norm(q_,axis=1,keepdims=True)+1e-6; q_=N[z_]*(1-t_)+q_*t_; N[z_]=q_/(np.linalg.norm(q_,axis=1,keepdims=True)+1e-9)
# どこからも見えない面を捨てる
seen=np.zeros(len(F),bool)
for a in range(0,360,24):
    for e in(-35,0,30,60): a_,e_=np.radians([a,e]); r=np.array([np.cos(a_),0,-np.sin(a_)]); fw=np.array([np.sin(a_)*np.cos(e_),np.sin(e_),np.cos(a_)*np.cos(e_)]); up=np.cross(fw,r); fb,_,_=raster(np.stack([450+P@r*480,520-(P@up-.86*up[1])*480],1),P@fw,F,900,1040); seen[np.unique(fb[fb>=0])]=True
F=F[seen|np.isin(part[F[:,0]],[names.index(n) for n in names if n[:3] in('leg','arm','teL','teR') or n in('core','head')])]; print('点',len(P),'面',len(F),'%.0f秒'%(time.time()-t0))
sc=np.array([dict(head=c.get('kaos',2.6),hair=1.3,lamp=1.5).get(names[i],1.) for i in part]); at=xatlas.Atlas(); at.add_mesh((P*sc[:,None]).astype(np.float32),F.astype(np.uint32),N.astype(np.float32)); co=xatlas.ChartOptions(); co.max_iterations=1; co.max_cost=3; RES=int(__import__('os').environ.get('RES',2048)); po=xatlas.PackOptions(); po.resolution=RES; po.padding=4; po.bilinear=True; at.generate(co,po); vm,Fi,uv=at[0]; uv=np.asarray(uv,float); uv=uv/[at.width,at.height] if uv.max()>2 else uv; P,N,Wt,K,wind,part=[a[vm] for a in(P,N,Wt,K,wind,part)]; F=Fi.astype(int); print('展開',at.chart_count,at.width,at.height,'%.0f秒'%(time.time()-t0))
# 写す
IM={v:cv2.imread(f'c{k}_{v}.png',-1) for v in 'fbs'}; import os; HI={v:cv2.resize(cv2.imread(f'../sr/I{k}_{v}_tai.png' if os.path.exists(f'../sr/I{k}_{v}_tai.png') else f'../sr/I{k}_{v}.png')[160:4960],(2000,2400),interpolation=cv2.INTER_AREA) for v in 'fbs' if c.get('hi') and (c['hi']==1 or v in c['hi']) and os.path.exists(f'../sr/I{k}_{v}.png')}; BAN={q:cv2.imread(f) for q,f in c.get('ban',{}).items()}
def nobasu(a,al): # 輪郭の外の紙の色を、近い布の色でうめる（ふちの白いかけらを出さない）
    m=cv2.erode((cv2.resize(al,a.shape[1::-1])>215).astype(np.uint8),np.ones((5,5))); _,lb=cv2.distanceTransformWithLabels(1-m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yx=np.zeros((lb.max()+1,2),int); ys,xs=np.where(m>0); yx[lb[ys,xs]]=np.c_[ys,xs]; q=yx[lb]; return a[q[...,0],q[...,1]]
for v in HI: HI[v]=nobasu(HI[v],IM[v][...,3]); IM[v]=np.dstack([nobasu(IM[v][...,:3],IM[v][...,3]),IM[v][...,3]])
def proj0(p,v): return (np.stack([p[:,0]/u+500,1200-p[:,1]/u],1),p[:,2]) if v=='f' else (np.stack([500-p[:,0]/u,1200-p[:,1]/u],1),-p[:,2]) if v=='b' else (np.stack([cz-p[:,2]/u,1200-p[:,1]/u],1),p[:,0])
def proj(p,nn,v,n):
    q,d=proj0(p,v); im=c.get('im',{}).get((v,n)); tb=c['parts'].get(n,{}).get('R'); wr=v+n in c.get('wrap',()); hd_=c.get('face3',{}).get(v)
    if hd_ and n in('head','hair','bun','kanzashi','tail','rib','rib2','rib3','hana'):
        if n in('head','hair') and c.get('mir',1): p=p.copy(); p[:,0]=X(H['cx'])+np.abs(p[:,0]-X(H['cx']))-(c.get('mige',0) if n=='head' else 0)*np.exp(-((p[:,0]-X(H['cx']))/.03)**2)*ss(Y(H['chin'])+.35*(Y(H['eye'])-Y(H['chin'])),Y(H['eye'])-.004,p[:,1])
        a=np.radians(hd_['yaw']); o=np.array([X(H['cx']),0,ZZ(H['nose']+70)]); R=lambda w:np.stack([(w[:,0]-o[0])*np.cos(a)+(w[:,2]-o[2])*np.sin(a),w[:,1],-(w[:,0]-o[0])*np.sin(a)+(w[:,2]-o[2])*np.cos(a)],1); k2=R(np.array([[X(H['cx']),Y(H['eye']),ZZ(H['nose']+hd_.get('de',10))],[X(H['cx']),Y(H['chin']),ZZ(H['nose']+hd_.get('dc',14))]])); w=R(p); z=lambda t:t[:,0]-1j*t[:,1]; e_,c_=[complex(*t) for t in hd_['pt']]; k_=z(k2); g=(z(w)-k_[0])*(c_-e_)/(k_[1]-k_[0])+e_; return np.stack([g.real,g.imag],1),w[:,2]
    ln=c.get('line',{}).get((v,n))
    if ln: ln=np.array(ln,float); q=np.stack([500+p[:,0]/u-np.interp(q[:,1],ln[:,0],ln[:,1])+np.interp(q[:,1],ln[:,0],ln[:,3]),np.interp(q[:,1],ln[:,0],ln[:,2])],1)
    if tb is None: 
        if im is not None: q=q+np.array(im,float)
        return q,d
    y=q[:,1]; T_=np.array(tb,float); a,b=(np.interp(y,T_[:,0],T_[:,j]) for j in((3,4) if v=='s' else (1,2)))
    if v=='b': a,b=1000-b,1000-a
    s_=(q[:,0]-a)/(b-a+1e-6)
    if wr: t=np.arctan2({'f':nn[:,0],'b':-nn[:,0],'s':-nn[:,2]}[v],np.abs(nn[:,0] if v=='s' else nn[:,2])+1e-6)*2/np.pi; s_=.5+.42*t
    if im is not None: I=np.array(im,float); y,a,b=(np.interp(y,I[:,0],I[:,j]) for j in(1,2,3))
    return np.stack([a+s_*(b-a),y],1),d
SRC={}
for v in 'fbs':
    im=IM[v][...,:3]; pd=np.linalg.norm((cv2.cvtColor(cv2.GaussianBlur(im,(0,0),.8),cv2.COLOR_BGR2LAB).astype(float)-cv2.cvtColor(np.uint8([[c['paper']]]),cv2.COLOR_BGR2LAB)[0,0].astype(float))*[.8,1.3,1.3],axis=2); al=IM[v][...,3]>160
    for w_,po_ in c.get('cut',()):
        if w_==v: al=al&(cv2.fillPoly(np.zeros(al.shape,np.uint8),[np.array(po_,np.int32)],1)==0)
    al=cv2.erode(al.astype(np.uint8),np.ones((3,3)))>0; p2=np.zeros((len(P),2)); d=np.zeros(len(P))
    for i,n in enumerate(names):
        z_=part==i
        if z_.any(): p2[z_],d[z_]=proj(P[z_],N[z_],v,n)
    Fo=F[part[F[:,0]]!=FI]; fb,_,_=raster(p2,d,Fo,1000,1200); own=np.where(fb>=0,part[Fo[np.maximum(fb,0),0]],-1); small=cv2.resize(im,(500,600),interpolation=cv2.INTER_AREA)
    for i,n in enumerate(names):
        if v+n in c.get('skip',()): continue
        if v+n in c.get('wrap',()) or v+n in c.get('solo',()): fs_=F[part[F[:,0]]==i]; f1,_,_=raster(p2 if v+n not in c.get('wrap',()) else np.where((part==i)[:,None],proj0(P,v)[0],p2),d,fs_,1000,1200); own_=np.where((f1>=0),i,-1) if v+n in c.get('solo',()) else np.where(own==i,i,-1)
        else: own_=own
        ex=np.zeros(al.shape,bool); hv=BAN.get((v,n),HI.get(v))
        for po_ in c.get('cutp',{}).get((v,n),()): ex|=cv2.fillPoly(np.zeros(al.shape,np.uint8),[np.array(po_,np.int32)],1)>0
        if c.get('sora') and n not in('head','neck') and (v,n) not in BAN: I_=im.astype(int); ex|=cv2.dilate(((I_[...,0]>I_[...,2]+22)&(I_[...,0]>62)).astype(np.uint8),np.ones((5,5)))>0
        if n=='head' and v=='f' and c.get('hada'): eyy=c['face3']['f']['pt'][0][1]; ex|=cv2.dilate(((im.max(2)<c['hada'])&(np.arange(1200)[:,None]<eyy-c.get('hy',24))).astype(np.uint8),np.ones((7,7)))>0
        if n=='hair' and v!='b':
            I_m=im.astype(int); sk=(I_m[...,2]>I_m[...,0]+c.get('skin',(12,95))[0])&(I_m.max(2)>c.get('skin',(12,95))[1]) if c.get('skin',(12,95))[0]>0 else I_m.max(2)>105
            if v=='s': sk&=np.arange(1000)[None]<H['nose']+72
            if c.get('sora'): sk|=(I_m[...,0]>I_m[...,2]+8)
            ex|=cv2.dilate(sk.astype(np.uint8),np.ones((5,5)))>0
        if n in('hair','tail') and 'kiro' in c and not c.get('mono'):
            I_m=cv2.GaussianBlur(im,(0,0),1.2).astype(int); g_=int(max(c['kiro'][2]))+c.get('shiro',34); ex|=cv2.dilate(((I_m.max(2)>g_)|((I_m[...,2]>I_m[...,0]+c.get('hd',10)+14)&(I_m.max(2)>70)&(not(c.get('kazari') and (v=='b' or n=='tail'))))).astype(np.uint8),np.ones((5,5)))>0
        if (v,n) in BAN: im=cv2.resize(BAN[v,n],(1000,1200),interpolation=cv2.INTER_AREA); al_=BAN[v,n].min(2)[::2,::2]<250
        else: im=IM[v][...,:3]; al_=al
        m=(own_==i)&al_&~ex&(cv2.dilate((pd<c['pt'].get(n,c['pt']['_'])).astype(np.uint8),np.ones((3,3)))==0); m=cv2.erode(m.astype(np.uint8),np.ones((3,3)))>0
        if m.sum()<40: continue
        # 見えていない所は、同じ部位の近い色で広げる
        dt,lb=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yx=np.zeros((lb.max()+1,2),int); ys,xs=np.where(m); yx[lb[ys,xs]]=np.c_[ys,xs]; e=im[yx[lb][...,0],yx[lb][...,1]].astype(np.float32); e=np.where(e.max(2,keepdims=True)>70,228-(228-e)*(.28+.72*np.clip((110-e.max(2,keepdims=True))/40,0,1)),e).astype(np.float32) if n=='head' and c.get('usui') else e; b=cv2.GaussianBlur(e,(0,0),7); a=np.clip(dt/10,0,1)[...,None]; SRC[v,i]=(e*(1-a)+b*a,dt)
        if v in HI and not (n=='head' and c.get('usui')): up2=lambda q,f=cv2.INTER_LINEAR:cv2.resize(q,(2000,2400),interpolation=f); a2=up2(a)[...,None]; sm=np.clip(1-up2(dt)/1.2,0,1)[...,None]; e2=hv.astype(np.float32)*sm+up2(e)*(1-sm); SRC[v,i]=((e2*(1-a2)+up2(b)*a2).clip(0,255).astype(np.uint8),dt)
for a_,b_ in c.get('same',{}).items():
    for w_ in ('fsb' if c.get('same2') and a_=='armR' else c.get('samev','s')):
        if (w_,names.index(b_)) in SRC: SRC[w_,names.index(a_)]=SRC[w_,names.index(b_)]
for n_ in [q for q in c.get('fbu',()) if q in names]: SRC['f',names.index(n_)]=tuple(x_[:,::-1].copy() for x_ in SRC['b',names.index(n_)]) # 前から見えない部位は、後ろの絵を裏返して使う
for n_ in [q for q in c.get('bf',()) if q in names]: SRC['b',names.index(n_)]=SRC['f',names.index(n_)]
SRC={a:b for a,b in SRC.items() if names[a[1]] not in c.get('sol',{})}
fb,bc,_=raster(uv*RES,np.zeros(len(uv)),F,RES,RES); m=fb>=0; f=F[fb[m]]; b=bc[m][...,None]; Pq=(P[f]*b).sum(1); Nq=(N[f]*b).sum(1); Nq/=np.linalg.norm(Nq,axis=1,keepdims=True)+1e-9; pq=part[f[:,0]]; col=np.zeros((len(Pq),3)); wt=np.zeros(len(Pq))
for v in 'fbs':
    for i,n in enumerate(names):
        if (v,i) not in SRC: continue
        s=pq==i; nn=Nq[s]; nn=np.c_[nn[:,0]*np.where(Pq[s,0]<X(H['cx']),-1,1),nn[:,1:]] if v in c.get('face3',{}) and n in('head','hair') and c.get('mir',1) else nn; q=np.zeros((len(Pq),2)); q[s]=proj(Pq[s],nn,v,n)[0]; wr=v+n in c.get('wrap',()); yw=np.radians(c.get('face3',{}).get(v,{}).get('yaw',0)) if n in('head','hair') else 0; ft=(1200-Pq[s,1]/u>1108) if n[:3]=='leg' else np.zeros(len(nn),bool); wa=any(w_+n in c.get('wrap',()) for w_ in 'fbs'); face=np.where(ft,.02,.72) if wr else nn[:,2]*np.cos(yw)-nn[:,0]*np.sin(yw) if v=='f' else -nn[:,2] if v=='b' else np.abs(nn[:,0])*(c['parts'].get(n,{}).get('side',1) if n!='head' else c.get('hs',.72)); face=np.where(ft,face,0)*(1.) if wa and v=='s' and not wr else face; im,dt=SRC[v,i];
        def smp(a):
            xy=(q[s]*(a.shape[1]/1000)-.5).astype(np.float32); return np.concatenate([cv2.remap(a.astype(np.float32),xy[j:j+30000,:1],xy[j:j+30000,1:],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3 if a.ndim==3 else 1) for j in range(0,len(xy),30000)])
        if c.get('kaof') and n=='head': fr=ss(ZZ(H['nose']+84),ZZ(H['nose']+66),Pq[s,2]); face=np.maximum(face,.8*fr) if v=='f' else face*(1-fr)
        g=np.clip(face,0,1)**4*np.exp(-smp(dt)[:,0]/14)+1e-5*np.clip(face+.3,0.02,1)*np.exp(-smp(dt)[:,0]/60)+1e-9; col[s]+=smp(im)*g[:,None]; wt[s]+=g
for n,cc in c.get('sol',{}).items():
    s=pq==names.index(n); col[s]=np.array(cc)*(.78+.22*np.clip(Nq[s,1:2]*.5+.6,0,1)); wt[s]=1
col/=wt[:,None]+1e-12;
if KA is not None: # 束の色と、髪の地にのびた肌色を抜く
    s=pq==FI; kt=cKDTree(M['kanfusa'][0]); dd,ii=kt.query(P); at_=KA[ii]; qa=(at_[f]*b).sum(1); ir=iro(qa[s],c['kiro']); hi_=names.index('hair'); e_=np.zeros((s.sum(),3)); w_=np.zeros((s.sum(),1))
    for v_ in 'fsb':
        if (v_,hi_) not in SRC: continue
        im_,dt_=SRC[v_,hi_]; q0=proj(Pq[s],Nq[s],v_,'hair')[0]; xy=(q0-.5).astype(np.float32); im2=im_.astype(np.float32); g_=np.concatenate([cv2.remap(im2,xy[j:j+30000,:1],xy[j:j+30000,1:],1,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3) for j in range(0,len(xy),30000)]); a_=(np.clip(Nq[s,2:3],0,1) if v_=='f' else np.clip(-Nq[s,2:3],0,1) if v_=='b' else np.clip(np.abs(Nq[s,:1]),0,1))**2+1e-4; e_+=g_*a_; w_+=a_
    e_/=w_; L1=ir.mean(1,keepdims=True); L2=np.array(c['kiro'][1],float).mean(); col[s]=e_*(1-c.get('suji',.55)+c.get('suji',.55)*np.clip(L1/L2,.45,1.9)); nm=qa[s][:,2]>14; hm=(qa[s][:,2]>5)&~nm; tt=qa[s][:,0]; col[s]=np.where(hm[:,None],np.where((np.abs((tt*7)%1-.5)<.09)[:,None],np.array([150,176,70.]),np.array([52,62,188.])*(.72+.34*np.sin(tt*150+qa[s][:,1]*5))[:,None]),col[s]); col[s]=np.where(nm[:,None],np.array([92,126,118.])*(.86+.16*np.sin(qa[s][:,1]*22+tt*3)-.10*np.sin(tt*9))[:,None],col[s]); s=np.where(pq==names.index('hair'))[0]; q_=col[s]; yy=1200-Pq[s,1]/u; ba=np.array(c['kiro'][1],float); L_=q_.max(1); sk=(q_[:,2]>q_[:,0]+c.get('hd',10))&(L_>c.get('hl',88)) if not c.get('mono') else L_>95; ear=np.abs(Nq[s,0])>.80 if c.get('mimi') else np.zeros(len(s),bool); w=(sk&~ear).astype(float); fr=ss(.35,.8,Nq[s,2])*ss(H['eye']-60,H['eye']-20,yy); w=np.maximum(w,fr); inn=ss(.30,-.1,(Nq[s]*np.stack([Pq[s,0]-X(H['cx']),0*yy,Pq[s,2]-zc],1)/(np.hypot(Pq[s,0]-X(H['cx']),Pq[s,2]-zc)+1e-6)[:,None]).sum(1)); inn=np.maximum(inn,ss(-.35,-.6,Nq[s,1])*(yy<H['chin']+10)); inn=inn*ss(H['eye']-62,H['eye']-20,yy); w=np.maximum(w,inn)[:,None]; us=ss(.2,-.3,Nq[s,2])[:,None]; q_=np.where(sk[:,None],np.array(c['kiro'][1],float),q_); w=w*(1-us*(1-.0)); q_=q_*(1-.45*inn[:,None]*us); col[s]=q_*(1-w)+np.array(c['kiro'][0],float)*(1-.15*inn[:,None])*w
if 'fusa' in c and 'tail' in names and not c.get('kazari'): # 結い目に残った肌色と紙の色は、髪の地の色へ
    s=np.where(pq==names.index('tail'))[0]; q_=col[s]; w=np.maximum(ss(4,20,q_[:,2]-q_[:,0]),ss(max(c['kiro'][2]),max(c['kiro'][2])+30,q_.max(1)))[:,None]; col[s]=q_*(1-w)+np.array(c['kiro'][1],float)*w
if 'fusa' in c and 'tail' in names: # 正面から見た、結い上げた髪の色を、束とそろえる
    s=np.where(pq==names.index('tail'))[0]; w=ss(.15,.6,Nq[s,2])[:,None]*c.get('tailw',.35); q_=(Pq[s,0]/u+np.sin(Pq[s,1]/u*.05)*4)/9.; r_=np.floor(q_); col[s]=col[s]*(1-w)+iro(np.stack([np.clip((1200-Pq[s,1]/u)/260,.05,1),q_-r_,(r_*.618)%1],1),c['kiro'])*w
if 'kao' in c: # 描き起こした正面の顔
    g=cv2.imread(c['kao']).astype(np.float32); s=np.where(pq==names.index('head'))[0]; xy=np.stack([(Pq[s,0]-X(H['cx']))/u+80,(Y(H['eye'])-Pq[s,1])/u+70],1).astype(np.float32)*10; b_=np.concatenate([cv2.remap(g,xy[j:j+30000,:1],xy[j:j+30000,1:],1,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3) for j in range(0,len(xy),30000)]); w=ss(.05,.35,Nq[s,2])[:,None]; w=w*(ss(ZZ(H['nose']+68),ZZ(H['nose']+56),Pq[s,2])[:,None] if c.get('kiri') else 1.); kn=(ss(H['chin']+30,H['chin']+16,1200-Pq[s,1]/u) if c.get('kiri') else ss(H['chin']+9,H['chin']+3,1200-Pq[s,1]/u))[:,None] if 'kaoc' in c else 1.; col[s]=(b_*w+np.where((((Nq[s,2:3]<-.25)&((1200-Pq[s,1:2]/u)<H['eye']+20))|((Pq[s,2:3]<ZZ(H['nose']+64))&((1200-Pq[s,1:2]/u)<H['chin']-12)&bool(c.get('kiri')))),np.array(c.get('okuiro',(34,31,31)),float),np.array(c.get('kaoc',(172,184,192)),float))*(1-w))*kn+col[s]*(1-kn)
if 'sk' in c: # 袖の後ろも同じ柄、結った髪の後ろは夜空の青を抜く
    g=cv2.imread(c['sk']).astype(np.float32)[:1200]
    for n,x0 in(('armL',1150),('armR',250)):
        s=np.where(pq==names.index(n))[0]; w=(ss(.05,-.35,Nq[s,2])*ss(662,650,1200-Pq[s,1]/u))[:,None]; xy=np.stack([x0+Pq[s,0]/u*2,(1200-Pq[s,1]/u-150)*2],1).astype(np.float32); b_=np.concatenate([cv2.remap(g,xy[j:j+30000,:1],xy[j:j+30000,1:],1,borderMode=cv2.BORDER_REFLECT).reshape(-1,3) for j in range(0,len(xy),30000)]); col[s]=b_*w+col[s]*(1-w)
    s=pq==names.index('bun'); col[s,0]=np.minimum(col[s,0],col[s,2]*1.08); col[s,1]=np.minimum(col[s,1],col[s,2])
if c['id']=='yoi' and not c.get('sugata'): # わきは花柄、帯は前の色のまま横へ。袖口の中は、薄紫の裏地と赤いふち
    g=cv2.imread(c['sk']).astype(np.float32)[:1200]; s=np.where(pq==names.index('core'))[0]; y_=1200-Pq[s,1]/u; w=ss(.5,.8,np.abs(Nq[s,0]))*np.maximum(ss(432,424,y_),ss(520,528,y_))*ss(262,275,y_); xy=np.stack([np.where(Pq[s,0]>0,1330,350)+(Pq[s,2]/u)*2,(y_-200)*2],1).astype(np.float32); b_=np.concatenate([cv2.remap(g,xy[j:j+30000,:1],xy[j:j+30000,1:],1,borderMode=cv2.BORDER_REFLECT).reshape(-1,3) for j in range(0,len(xy),30000)]); col[s]=b_*w[:,None]+col[s]*(1-w[:,None])
    for n in('armL','armR'):
        R_=c['parts'][n]['R'][-1]; s=np.where(pq==names.index(n))[0]; y_=1200-Pq[s,1]/u; x_=Pq[s,0]/u+500; z_=cz-Pq[s,2]/u; r_=np.hypot((x_-(R_[1]+R_[2])/2)/((R_[2]-R_[1])/2),(z_-(R_[3]+R_[4])/2)/((R_[4]-R_[3])/2)); k_=(Nq[s,1]<-.45)&(y_>628); d_=ss(.80,.35,r_)[:,None]; q_=np.array([150,132,140.])*(1-d_)+np.array([40,26,44.])*d_; q_=np.where((r_>.90)[:,None],np.array([40,32,128.]),q_); col[s[k_]]=q_[k_]
if c['id']=='yoi' and not c.get('sugata'): # えり首に写った夜空の青を、内がわは肌、外がわは着物の地の色へ
    s=np.where((pq==names.index('core'))|(pq==names.index('neck'))|(pq==names.index('head')))[0]; y_=1200-Pq[s,1]/u; x_=np.abs(Pq[s,0]/u+500-502); hd=pq[s]!=names.index('core'); bl=np.where(hd,y_>221,(y_<243)&(col[s][:,0]>col[s][:,2]+3)); inn=(pq[s]!=names.index('core'))|(x_<36*(314-y_)/78-3); col[s[bl&inn]]=(122,142,190); col[s[bl&~inn]]=(34,24,28); wt[s[bl]]=1
if 'sk' in c: # 裾まで描き足した着物。前から後ろまで一枚で巻く
    g=cv2.imread(c['sk']).astype(np.float32); s=np.where(pq==names.index('skirt'))[0]; th=np.arctan2(Pq[s,0]-X(502),Pq[s,2]-ZZ(520)); R_=c['parts']['skirt']['R']; xy=np.stack([(th/(2*np.pi)+.5)*(g.shape[1]-1),(1200-Pq[s,1]/u-R_[0][0])/(R_[-1][0]-R_[0][0])*(g.shape[0]-1)],1).astype(np.float32); col[s]=np.concatenate([cv2.remap(g,xy[j:j+30000,:1],xy[j:j+30000,1:],1,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3) for j in range(0,len(xy),30000)])
if c.get('shironuki'): # 裾の破れ目に残った紙の白。かたまりだけを、近くの布の色でうめる
    s=np.where(np.isin(pq,[names.index(n) for n in c['shironuki'] if n in names]))[0]; w_=col[s].min(1)>c.get('shiroi',118); t_=cKDTree(Pq[s]); k9=t_.query(Pq[s][w_],k=60)[1]; d9=w_[k9].mean(1); f_=np.where(w_)[0][d9>.30]; g_=np.where(~w_)[0]; g_=g_[col[s][g_].max(1)<100] if (col[s][g_].max(1)<100).sum()>1000 else g_; j_=cKDTree(Pq[s][g_]).query(Pq[s][f_],k=12)[1]; col[s[f_]]=col[s[g_]][j_].mean(1); print('白をうめた',len(f_),'/',int(w_.sum()))
if c.get('sugata'): # オリジナルの着物（yoi5.py）を貼る
    from yoi5 import nuru
    for n in names:
        s=np.where(pq==names.index(n))[0]
        if len(s): col[s]=nuru(n,Pq[s,0]/u+500,1200-Pq[s,1]/u,cz-Pq[s,2]/u,Nq[s],col[s],c)
if c.get('ude'): # 肩の上に写りこんだ紙の白と桃を羽織の藍へ。袖の中の腕は、設定画の灰白の布を巻き、手は肌の色
    for n,sg in(('armL',1),('armR',-1)):
        s=np.where(pq==names.index(n))[0]; y_=1200-Pq[s,1]/u; q_=col[s]; ai=(q_[:,0]>q_[:,2]*1.6)&(q_.max(1)<175)&(y_<320); a_=np.median(q_[ai],0) if ai.sum()>50 else np.array([128,52,46.]); up_=ss(.10,.50,Nq[s,1])*ss(318,290,y_); hot=ss(150,205,q_.max(1))*ss(330,318,y_)*.75*ss(26,4,q_[:,2]-q_[:,1]-20); w_=np.maximum(up_,hot)[:,None]; q_=q_*(1-w_)+a_*(.90+.16*np.clip(Nq[s,2:3],-1,1)+.05*np.sin(y_*.16+Pq[s,2]*60)[:,None])*w_
        th=np.arctan2(Nq[s,0]*sg,Nq[s,2]); r_=(y_+th*7)/17.; f_=r_-np.floor(r_); nu=np.array([206,196,188.])*(.84+.16*np.sin(np.pi*np.clip(f_*1.15,0,1))**.6)[:,None]*(.9+.1*np.clip(Nq[s,2:3],-1,1)); b_=ss(372,380,y_)[:,None]; uc=ss(322,332,y_)[:,None]; q_=q_*(1-uc)+a_*.72*uc; col[s]=q_*(1-b_)+nu*b_ # 手は komono.ts
    for n,sg in(('legL',1),('legR',-1)): # 足の内がわに写った紙の白を、ズボンの藍へ
        s=np.where(pq==names.index(n))[0]; y_=1200-Pq[s,1]/u; q_=col[s]; uch=ss(.05,-.35,Nq[s,0]*sg)*ss(940,915,y_); ai=(q_[:,0]>q_[:,2]*1.35)&(q_.max(1)<120)&(y_<930); a_=np.median(q_[ai],0); w_=np.maximum(uch*ss(70,115,q_.max(1)),uch*.35)[:,None]; col[s]=q_*(1-w_)+a_*(.92+.10*np.sin(Pq[s,2]/u*.35+y_*.03)[:,None])*w_
    s=np.where(pq==names.index('head'))[0]; y_=1200-Pq[s,1]/u; q_=col[s]; te=np.median(q_[(q_[:,2]>205)&(y_>130)&(y_<175)],0); w_=(ss(.38,.60,np.abs(Nq[s,0]))*ss(140,148,y_)*ss(202,194,y_)*ss(14,40,te[2]-q_[:,2]))[:,None]; col[s]=q_*(1-w_)+te*.95*w_ # 横顔のあごに写った、輪郭の濃い線
    s=np.where(pq==names.index('coat'))[0]; col[s]*=1-.5*(ss(-.25,-.6,Nq[s,1])*ss(780,800,1200-Pq[s,1]/u))[:,None] # 裂け目の切り口は、かげに
tx=np.zeros((RES,RES,3),np.float32); tx[m]=col; dt,lb=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yx=np.zeros((lb.max()+1,2),int); ys,xs=np.where(m); yx[lb[ys,xs]]=np.c_[ys,xs]; tx=tx[yx[lb][...,0],yx[lb][...,1]].clip(0,255).astype(np.uint8); lv=c.get('lift',1.); tx=(255*(tx/255.)**(1/lv)).clip(0,255).astype(np.uint8); cv2.imwrite(f't{k}.png',tx); print('写し %.0f秒'%(time.time()-t0))
# 見くらべ
o=[]
for yw in(0,45,90,135,180,270):
    a=np.radians(yw); x=P[:,0]*np.cos(a)-P[:,2]*np.sin(a); z=P[:,0]*np.sin(a)+P[:,2]*np.cos(a); fb,bc,_=raster(np.stack([210+x*500,900-P[:,1]*500],1),z,F,420,920); m=fb>=0; t_=(uv[F[fb[m]]]*bc[m][...,None]).sum(1)*RES; im=np.full((920,420,3),(90,60,90),np.uint8); im[m]=tx[np.clip(t_[:,1].astype(int),0,RES-1),np.clip(t_[:,0].astype(int),0,RES-1)]; o.append(im)
def ill(v): a=IM[v]; g=(a[...,:3]*(a[...,3:]/255.)+np.array([90,60,90])*(1-a[...,3:]/255.)); q=500*u; return cv2.warpAffine(g,np.float32([[q,0,210-500*q],[0,q,900-1200*q]]),(420,920),flags=cv2.INTER_AREA,borderValue=(90,60,90)).astype(np.uint8)
q=[]
for yw in(0,30,60,90):
    a=np.radians(yw); x=(P[:,0]-X(H['cx']))*np.cos(a)-P[:,2]*np.sin(a); z=(P[:,0]-X(H['cx']))*np.sin(a)+P[:,2]*np.cos(a); fb,bc,_=raster(np.stack([260+x*1500,250-(P[:,1]-Y(H['eye']))*1500],1),z,F,520,560); m=fb>=0; t_=(uv[F[fb[m]]]*bc[m][...,None]).sum(1)*RES-.5; im=np.full((560,520,3),(90,60,90),np.uint8); im[m]=np.concatenate([cv2.remap(tx,t_[j:j+30000,:1].astype(np.float32),t_[j:j+30000,1:].astype(np.float32),1).reshape(-1,3) for j in range(0,len(t_),30000)]); q.append(im)
cv2.imwrite(S+f'ev/H{k}.jpg',np.hstack(q)); cv2.imwrite(S+f'ev/M{k}.jpg',np.hstack([ill('f'),*o,ill('b')]))
if len(sys.argv)>2:
    Nx=N.copy()
    if KA is not None: # 髪の殻も、頭の丸みで照らす
        z_=part==names.index('hair'); r_=np.stack([P[z_,0]-kb.cx,(P[z_,1]-float(Y(H['eye'])))*.55,P[z_,2]-zc],1); r_/=np.linalg.norm(r_,axis=1,keepdims=True)+1e-9; o_=ss(.05,.5,(N[z_]*r_).sum(1))[:,None]; r_=(r_*.6+N[z_]*.4)*o_+np.array([0,.4,.92])*(1-o_); Nx[z_]=r_/np.linalg.norm(r_,axis=1,keepdims=True)
    n=len(P); q=np.zeros(n,dtype=[('p','<i2',3),('n','i1',3),('s','u1'),('k','u1',4),('w','u1',4),('a','u1'),('z','u1')]); q['p']=np.round(P/2*32767); q['n']=np.round(Nx*127); q['s']=np.where((part==names.index('head'))&(P[:,2]>ZZ(H['nose']+34)),158,128) if KM is not None else 128; w=np.round(Wt*255).astype(int); w[:,0]+=255-w.sum(1); q['k']=K; q['w']=w; q['a']=np.round(wind.clip(0,1)*255); 
    if KM is not None:
        od_,ww_,_=weight('kanfusa',KM[0]); m_=len(KM[0]); q2=np.zeros(m_,dtype=q.dtype); q2['p']=np.round(KM[0]/2*32767); q2['n']=np.round(KM[3]*127); q2['s']=np.where(ky_==9,255,128); w=np.round(ww_*255).astype(int); w[:,0]+=255-w.sum(1); q2['k']=od_; q2['w']=w; q2['a']=np.round(.16*ss(H['eye']+20,H['chin']+30,1200-KM[0][:,1]/u)*255); q2['z']=54; q=np.concatenate([q,q2]); F=np.vstack([F,KM[1]+n]); uv=np.vstack([uv,KM[2]]); n+=m_; Image.fromarray(cv2.cvtColor(cv2.imread(f'kami{k}.png',-1),cv2.COLOR_BGRA2RGBA)).save(f"{sys.argv[2]}/{c['id']}_kami.webp",quality=88,method=5,exact=True)
    hd={**({'kiri':1} if KM is not None else {}),'v':n,'i':int(F.size),'bind':{a:[round(float(t),4) for t in bind[a]] for a in NM},'px':[1,1,0],'uv':1}; hj=json.dumps(hd).encode(); hj+=b' '*(-len(hj)%4); ix_=F.astype('<u2').tobytes(); ix_+=b'\0'*(-len(ix_)%4); bb=np.uint32(len(hj)).tobytes()+hj+zlib.compress(q.tobytes()+ix_+np.round(uv.clip(0,1)*65535).astype('<u2').tobytes(),9); open(f"{sys.argv[2]}/{c['id']}.bin",'wb').write(bb); Image.fromarray(tx[...,::-1]).save(f"{sys.argv[2]}/{c['id']}.webp",quality=88,method=5); print(c['id'],'点',n,'KB',len(bb)//1024)
