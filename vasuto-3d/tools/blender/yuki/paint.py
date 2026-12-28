# 肌を塗り、頭・目・まつ毛・まゆ を立ち姿の座標（m、Y上、Z前）へ置いて書き出す
from ko import *; from scipy.ndimage import gaussian_filter as gf; from scipy.spatial import cKDTree
h=np.load('head2.npz'); q=np.load('fit.npz'); V,f=h['v'],h['f']; X=h['Xp']; T=2048; ax=-.045; M=np.array([-1,1,1]); N=vnorm(V,f)
tz=lambda V: np.stack([.5+np.arctan2(V[:,0],V[:,2]-ax)/(2*np.pi),(V[:,1]+.20)/.36],1); uv=tz(V)
fu=uv[f]; ok=np.ptp(fu[:,:,0],1)<.5; o2=np.stack([uv[:,0]*T,(1-uv[:,1])*T],1); fb,bc,_=raster(o2,np.hypot(V[:,0],V[:,2]-ax),f[ok],T,T); m=fb>=0; pos=np.full((T,T,3),9.); pos[m]=(h['v0'][f[ok][fb[m]]]*bc[m][...,None]).sum(1)
hx=lambda s: np.array([int(s[i:i+2],16) for i in(4,2,0)],float); im=np.zeros((T,T,3)); im[:]=hx('f3b999')
def mix(a,c): 
    global im; im=im*(1-a[...,None])+hx(c)*a[...,None]
px=tz(X); pc=np.stack([px[:,0]*T,(1-px[:,1])*T],1)
def poly(I,b): z=np.zeros((T,T),np.uint8); cv2.fillPoly(z,[np.round(pc[I]*16).astype(np.int32)],255,cv2.LINE_AA,4); return gf(z/255.,b)
def blob(c,r): c=np.asarray(c,float); r=np.asarray(r,float); return np.exp(-((np.minimum(np.abs(pos[...,:2]*[1,1]-c),9)/r)**2).sum(2))*(pos[...,2]>-.03)*(pos[...,2]<9)
for s in(1,-1):
    e=X[[263 if s>0 else 33]][0]; ck=X[[280 if s>0 else 50]][0]
    mix(.60*blob([ck[0]*1.0,ck[1]+.004],[.017,.013]),'ec8f84'); mix(.58*blob([s*.031,.013],[.021,.009]),'d98468'); mix(.25*blob([s*.031,-.017],[.019,.005]),'df9582')
    ear=(np.abs(pos[...,0])>.058)&(pos[...,0]*s>0); mix(.35*gf(((pos[...,0]*s>.066)&(pos[...,2]<9)&(np.abs(pos[...,1])<.045)).astype(float),6),'e58f7c')
mix(.50*blob([0,X[4,1]-.001],[.0125,.0085]),'ea8468'); mix(.3*blob([0,X[4,1]+.02],[.006,.02]),'fbd3bd'); mix(.2*blob([0,.055],[.03,.02]),'f8cbb4'); mix(.22*blob([0,X[152,1]+.008],[.012,.006]),'f0a48c')
LO=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]; ctr=X[[13,14],:2].mean(0); Zc=900; org=ctr-[.05,.05]
def cpoly(I,sh,b): # 顔の正面の座標で多角形を塗り、肌の座標へ写す
    from scipy.interpolate import splprep,splev
    p=(X[I,:2]-ctr)*sh+ctr; z=np.zeros((Zc,Zc),np.uint8); q_=((p-org)/.1*Zc); tck,_=splprep(np.vstack([q_,q_[:1]]).T,s=18,per=1); q_=np.stack(splev(np.linspace(0,1,200),tck),1); cv2.fillPoly(z,[np.round(q_*16).astype(np.int32)],255,cv2.LINE_AA,4); z=gf(z/255.,b); a=((pos[...,:2]-org)/.1*Zc).astype(np.float32); return cv2.remap(z.astype(np.float32),a[...,0],a[...,1],cv2.INTER_LINEAR,borderValue=0)*(pos[...,2]>.0)
LPM=cpoly(LO,np.array([1.,.86]),7); mix(.86*LPM,'e27a66'); mix(.22*LPM*(pos[...,1]>ctr[1]),'bd5a4c'); mix(.35*LPM*blob([0,X[17,1]+.0035],[.006,.0018]),'fbc4b6')
inn=np.zeros((T,T)); inn[m]=(h['att'][f[ok][fb[m]],1]*bc[m]).sum(1); mix(.8*np.clip(gf(inn,1.5),0,1),'7d352e')
np.save('brow.npy',np.array([[X[i] for i in(107,66,105,63,70)],[X[i] for i in(55,65,52,53,46)]]))
# 上まぶたの線：ふちの曲線と、目じりのはね
up,lo=h['up'],h['lo']; C,r=h['C'],float(h['r']); upD=np.stack([np.interp(np.linspace(0,1,500),np.linspace(0,1,len(up)),up[:,k]) for k in range(3)],1); de=np.full((T,T),1.); mm=m; de[mm]=np.minimum(cKDTree(upD).query(pos[mm])[0],cKDTree(upD*M).query(pos[mm])[0]); mix(.85*np.exp(-(de/.0011)**2),'3a1d1a'); mix(.28*np.exp(-(de/.004)**2),'8a4a3c')
# 二重の線
crs=up+(up-lo[:len(up)])*0; crs=up.copy(); tt_=np.linspace(0,1,len(up)); crs[:,1]+=.0046*np.sin(tt_*np.pi)**.5+.0006; crs=np.stack([np.interp(np.linspace(0,1,600),tt_,gf(crs[:,k],1.)) for k in range(3)],1); dk=np.full((T,T),1.); dk[mm]=np.minimum(cKDTree(crs[:,:2]).query(pos[mm][:,:2])[0],cKDTree((crs*M)[:,:2]).query(pos[mm][:,:2])[0]); mix(.30*np.exp(-(dk/.0008)**2)*(pos[...,2]>0)*(pos[...,2]<9),'b0664f')
dl=np.full((T,T),1.); dl[mm]=np.minimum(cKDTree(lo).query(pos[mm])[0],cKDTree(lo*M).query(pos[mm])[0]); mix(.5*np.exp(-(dl/.0008)**2),'8a4640')
# 頭皮は髪の色（生え際はぼかす）
q_=pos-np.array([0,.035,-.05]); el=np.degrees(np.arctan2(q_[...,1],np.hypot(q_[...,0],q_[...,2]))); az=np.degrees(np.arctan2(np.abs(q_[...,0]),q_[...,2])); mix(np.clip((el-np.interp(az,[0,20,42,58,72,84,96,115,180],[37,36,29,14,-8,-22,-14,-52,-50])-1)/6,0,1)*(pos[...,2]<9)*.92,'c9c2cc')
cv2.imwrite('skin.png',im.clip(0,255).astype(np.uint8))
# --- 立ち姿へ ---
u=1.72/2400; R,s,T3=q['R0'],float(q['s0']),q['T0']; z=np.load(D+'low_00.npz'); nm=[str(a) for a in z['names']]; hd=z['part']==nm.index('head'); Pl=z['P'][hd]
to=lambda P: np.stack([((s*P@R.T)[:,0]+T3[0]-1000)*u,1.72+((s*P@R.T)[:,1]+T3[1])*u,(s*P@R.T)[:,2]*u],1)
tip=to(X[[4]])[0]; near=np.hypot(Pl[:,0]-tip[0],Pl[:,1]-tip[1])<.006; z0=np.median(Pl[near&(Pl[:,2]>.05),2])-tip[2]; print('奥行き',z0,'鼻先',tip,'倍率',s*u)
W=lambda P: to(P)+[0,0,z0]; Rw=R; k=s*u
def ringUp(n=60): t=np.linspace(0,1,n); return np.stack([np.interp(t,np.linspace(0,1,len(up)),up[:,c]) for c in range(3)],1)
rr_=np.hypot(V[:,0],V[:,2]+.055); cut=(V[:,1]<-.105)&(rr_>.052)|(V[:,1]<-.15); f2=f[~cut[f].any(1)]
np.savez('yuki_head.npz',v=W(V),f=f2,uv=uv,X=W(X),up=np.stack([W(up),W(up*M)]),lo=np.stack([W(lo),W(lo*M)]),C=np.stack([W(C[None])[0],W((C*M)[None])[0]]),r=r*k,g=np.stack([R@h['gL'],R@h['gR']]),brow=np.stack([W(b) for b in np.load('brow.npy')]),browR=np.stack([W(b*M) for b in np.load('brow.npy')]),R=R,k=k,N=N@R.T,ear=h['att'][:,2],T=np.r_[(T3[0]-1000)*u,1.72+T3[1]*u,z0],keep=~np.isin(z['part'],[nm.index('head'),nm.index('hair')]))
cv2.imwrite(S+'ev/Q.jpg',cv2.resize(im[300:1700,424:1624].clip(0,255).astype(np.uint8),(857,1000)))
