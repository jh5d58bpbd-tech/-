# ヨイ：夜の背景から、髪と花・かんざし・下げ飾りを切り抜き、正面・横・後ろの面と顔を作る（描き足さない）: python sho5.py
import cv2,numpy as np
F=cv2.imread('H5_f.png'); Sd=cv2.imread('H5_s.png'); H,W=F.shape[:2]; x=np.arange(W)/4.; yy=np.repeat(np.arange(H,dtype=np.float32)[:,None],W,1); y=yy[:,0]/4-40
def poly(*qs):
    o=np.zeros((H,W),np.uint8)
    for q in qs: cv2.fillPoly(o,[((np.array(q,float)+[0,40])*4).astype(np.int32)],1)
    return o>0
def cond(a): I=cv2.GaussianBlur(a,(0,0),1.2).astype(int); return I,(I[...,0]-I[...,2]<20)
I,nb=cond(F); mx=I.max(2)
out=poly([(436,214),(430,150),(440,112),(452,96),(462,84),(462,68),(486,60),(482,47),(500,46),(520,38),(530,28),(545,38),(560,29),(580,27),(600,33),(620,49),(633,72),(664,68),(672,60),(700,66),(700,100),(700,118),(690,122),(700,130),(700,158),(690,168),(672,165),(672,180),(663,232),(641,232),(632,252),(597,252),(596,226),(592,238),(577,238),(583,203),(575,200),(566,215),(545,245),(535,245),(537,225),(545,200),(505,208),(486,196),(480,196),(470,214)])
sk=poly([(482,130),(486,110),(497,97),(510,92),(530,92),(545,108),(558,135),(566,165),(568,250),(508,250),(505,204),(488,192),(482,170)])
m=out&nb; m&=~(sk&(mx>104)); m&=~poly([(481,121),(500,117),(528,116),(550,122),(552,152),(481,152)],[(494,150),(523,150),(523,187),(494,187)],[(484,186),(505,200),(545,192),(545,206),(505,212),(484,196)]); m|=poly([(500,62),(530,54),(560,52),(600,40),(620,60),(626,75),(600,90),(570,100),(545,100),(530,82),(500,84)],[(565,110),(600,140),(590,195),(630,196),(640,150),(600,120)])&nb
hx=np.interp(x,[0,440,458,502,545,575,1000],[22,462,483,507,563,600,1025]); fx=np.zeros((H,W),np.float32); d=np.abs(x-502); fx[:]=505+np.interp(d,[0,11,35,45,60,300],[0,15,46,58,78,318]); hx=np.repeat(cv2.GaussianBlur(hx.astype(np.float32)[None],(61,1),0),H,0)
R=lambda im,mp,f=cv2.INTER_CUBIC:cv2.remap(im,mp*4,yy,f)
h=R(F,hx); mh=R(m.astype(np.uint8)*255,hx,cv2.INTER_LINEAR)>127
n,lb,st,_=cv2.connectedComponentsWithStats(mh.astype(np.uint8)); mh=np.isin(lb,[i for i in range(1,n) if st[i,4]> 2600])
f=R(F,fx); l_=np.zeros((H,W),np.uint8)
for sg in(1,-1): # まゆと、ほおにかかった一本の毛を消す
    for t_ in([(481,113),(481,119),(479,127),(476.5,136)],[(474,113),(471,121),(470,128)],[(466,144),(469,152),(471.5,160),(474.5,170)],[(478,169),(480.5,166)],[(469,167),(473,171.5),(480,173.5)]): cv2.polylines(l_,[((np.array([(502+sg*(px-502),py) for px,py in t_])+[0,40])*4).astype(np.int32)],False,255,15)
f=cv2.inpaint(f,l_,5,cv2.INPAINT_TELEA); cv2.imwrite('S5_f.png',f); q=cv2.remap(np.where(sk&(I.max(2)<100),255,0).astype(np.uint8),fx*4,yy,cv2.INTER_LINEAR); np.save('S5_f.npy',q[:1196]>90)
# 横
l_=np.zeros((H,W),np.uint8); cv2.fillPoly(l_,[((np.array([(468,76),(474,71),(484,72),(484,81),(472,82)])+[0,40])*4).astype(np.int32)],255); Sd=cv2.inpaint(Sd,l_,5,cv2.INPAINT_TELEA); J,nb=cond(Sd); mj=J.max(2)
so=poly([(400,118),(405,95),(430,70),(455,55),(468,51),(486,43),(500,28),(530,24),(555,30),(580,45),(592,65),(606,78),(622,71),(630,72),(630,88),(612,106),(648,112),(648,122),(625,124),(645,158),(640,163),(622,160),(628,176),(618,180),(610,166),(604,196),(597,203),(598,228),(590,248),(580,246),(585,206),(570,209),(566,246),(553,246),(552,205),(536,202),(530,230),(505,235),(490,225),(480,205),(466,207),(440,213),(428,195),(418,170),(418,140),(408,135)])
ms=so&nb; ms&=~(poly([(400,206),(700,206),(700,262),(400,262)])&(J[...,2]>J[...,0]+28)&(mj>95)&~poly([(545,200),(600,200),(600,262),(545,262)])); ms|=poly([(422,108),(430,95),(446,90),(462,92),(480,120),(500,150),(530,190),(500,205),(468,206),(440,211),(430,195),(421,170),(420,160)],[(470,75),(500,60),(530,40),(560,42),(585,75),(600,150),(585,195),(560,200),(530,140),(500,120)])
fk=poly([(422,108),(430,95),(446,90),(464,94),(482,125),(500,150),(522,145),(532,160),(520,182),(500,205),(468,206),(440,211),(428,195),(420,165)]); kk=fk&(J[...,2]>J[...,0]+22)&(mj>105); ff=F[(135+40)*4:(175+40)*4,522*4:545*4].reshape(-1,3); g_=np.median(ff,0)/np.median(Sd[kk],0); kk=cv2.GaussianBlur(kk.astype(np.float32),(0,0),5)[...,None]; print('肌の倍率',g_); Sd=(Sd*(1+(g_-1)*kk)).clip(0,255).astype(np.uint8) # 横顔の肌を、正面の肌の明るさへ
n,lb,st,_=cv2.connectedComponentsWithStats(ms.astype(np.uint8)); ms=np.isin(lb,[i for i in range(1,n) if st[i,4]> 2600])
# 後ろ：正面の髪を裏返し、顔の所は横の絵の髪でうめる
bx=np.float32([[-1,0,2*502*4],[0,1,0]]); b=cv2.warpAffine(h,bx,(W,H)); mb=cv2.warpAffine(mh.astype(np.uint8),bx,(W,H))>0
from scipy.interpolate import griddata; t_=np.linspace(0,1,9)
C_=np.array([(442,92),(458,68),(478,54),(500,56),(519,66),(533,77),(545,89),(552,102),(556,118)],float) # 結い目がわ（つながる所）
Hm=np.array([(458,136),(464,115),(474,99),(488,90),(502,89),(514,88),(528,92),(539,100),(548,113)],float) # 額の生えぎわ（裏返し）
Np=np.array([(450,160),(456,184),(470,196),(486,202),(502,205),(518,203),(533,197),(547,184),(556,160)],float) # えり足
q=np.linspace(0,1,41); I3=lambda A:np.stack([np.interp(q,t_,A[:,0]),np.interp(q,t_,A[:,1])],1); C3,H3,N3=I3(C_),I3(Hm),I3(Np); v_=np.linspace(0,1,31)[:,None,None]; Tg=((1-v_)*N3+v_*C3).reshape(-1,2); Sr=((1-v_)*H3+v_*C3).reshape(-1,2)
gx,gy=np.meshgrid(np.arange(430,575,1.),np.arange(45,212,1.)); mp=np.stack([griddata(Tg,Sr[:,k_],(gx,gy),'linear') for k_ in(0,1)],-1); ok=np.isfinite(mp[...,0]); mp=np.where(ok[...,None],mp,0).astype(np.float32); big=lambda a_:cv2.resize(a_,(gx.shape[1]*4,gx.shape[0]*4),interpolation=cv2.INTER_LINEAR); M_=big(mp); K_=big(cv2.erode(ok.astype(np.uint8),np.ones((3,3))).astype(np.float32))>.5
tex=cv2.remap(b,M_[...,0]*4,(M_[...,1]+40)*4,cv2.INTER_CUBIC).astype(np.float32); ty_=np.linspace(45,212,tex.shape[0])[:,None,None]; tx_=np.linspace(430,575,tex.shape[1])[None,:,None]
tex-=cv2.GaussianBlur(tex,(0,0),1.6); tex=cv2.remap(b,M_[...,0]*4,(M_[...,1]+40)*4,cv2.INTER_CUBIC).astype(np.float32)+.7*tex # 引きのばした毛を締める
tex=np.maximum(tex,0); lo_=cv2.GaussianBlur(tex.max(2),(0,0),26)[...,None]+1; k_=np.minimum(1,(44/lo_)**.85); k_=k_+(1-k_)*.75*np.clip((105-ty_)/35,0,1); gr=tex.mean(2,keepdims=True); tex=(tex*.72+gr*.28)*k_; tex*=1-.34*np.clip((ty_-110)/95,0,1)-.22*np.clip(np.abs(tx_-502)/56,0,1)**3
w=np.zeros((H,W),np.float32); w[(45+40)*4:(45+40)*4+K_.shape[0],430*4:430*4+K_.shape[1]]=K_; ho=w>0; ga=np.random.default_rng(4); nz=cv2.GaussianBlur(ga.normal(size=(1,W)).astype(np.float32),(0,0),5)[0]*12; ho&=(y[:,None]<np.interp(x,Np[:,0],Np[:,1])+nz-1)|(x<448)|(x>557); full=np.zeros((H,W,3),np.float32); full[(45+40)*4:(45+40)*4+K_.shape[0],430*4:430*4+K_.shape[1]]=tex; d_=cv2.distanceTransform((w>0).astype(np.uint8),cv2.DIST_L2,5); w=np.clip(d_/22,0,1)[...,None]; w=np.where(mb[...,None]&(y[:,None,None]<150),w,np.where(ho[...,None],1.,0)); b=(b*(1-w)+full*w).clip(0,255).astype(np.uint8); mb=(mb|ho)&~(poly([(462,206),(560,206),(560,260),(462,260)]))
for v,a_,m_ in(('f',h,mh),('s',Sd,ms),('b',b,mb)): cv2.imwrite(f'I5_{v}_h.png',a_); np.save(f'M5_{v}.npy',m_)
g=lambda a_,m_,x0:cv2.resize(np.where(m_[...,None],a_,(120,200,120)).astype(np.uint8)[0:1200,x0*4:x0*4+1200],(620,620),interpolation=cv2.INTER_AREA)
cv2.imwrite('../ev/s5.jpg',np.hstack([g(h,mh,380),g(Sd,ms,400),g(b,mb,325),cv2.resize(f[80:1080,1508:2508],(620,620))]))
