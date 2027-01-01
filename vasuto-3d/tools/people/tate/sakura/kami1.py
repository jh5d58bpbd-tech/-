# サクラの後ろ髪：設定画（四方向）の巻き毛を切り抜き、髪の本体に重ねる面にする: python kami1.py [出力先]
from yomi import *; sys.path.insert(0,'/tmp/claude-0/s/068880560709/scratchpad/t4'); from kamen import men; from scipy.spatial import cKDTree; from PIL import Image
S0='/tmp/claude-0/s/068880560709/scratchpad/'; T=1.72; u=T/1200; S=640; YT=-10; PX=1024/S; X0=dict(f=180,b=180,s=290); cz=500
h,q,F,uv=yomu(S0+'sk/moto/aya.bin'); L=np.load(S0+'sk/L.npy'); P=q['p']/32767*2; hz=L==3; HF=hz[F].all(1)
Q=np.stack([P[:,0]/u+500,1200-P[:,1]/u,cz-P[:,2]/u],1)
def me(v): # ゲームの形：見えている髪、髪以外、髪だけの輪郭（設定画の単位、一単位一画素）
    x,z={'f':(Q[:,0],-Q[:,2]),'b':(1000-Q[:,0],Q[:,2]),'s':(Q[:,2],Q[:,0]),'r':(Q[:,2],-Q[:,0])}[v]; p=np.stack([x,Q[:,1]+50],1); fb,_,_=raster(p,z,F,1000,1250); vi=fb>=0; ka=np.zeros_like(vi); ka[vi]=HF[fb[vi]]; f2,_,_=raster(p,z,F[HF],1000,1250); return ka,vi&~ka,f2>=0
def e(i,fl,dx): # 設定画。枠は me と同じ
    a=cv2.imread(S0+f'n9/K01_{i}.png',-1); a=a[:,::-1] if fl else a; M=np.float32([[1,0,dx*2],[0,1,100]]); return cv2.warpAffine(a,M,(2000,2500))
A={'f':e(0,0,-10),'b':e(2,0,0),'s':e(3,0,85),'r':e(1,1,85)}; tile=np.zeros((2048,2048,4),np.uint8); up=lambda m:cv2.resize(m.astype(np.uint8),(2000,2500),interpolation=0)>0; el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
def ao(a): # 髪の色：青、または黒に近い影
    c=a[...,:3].astype(int); b,g,r=c[...,0],c[...,1],c[...,2]; return (a[...,3]>120)&(b>=r+4)&(r<.62*b+22)&(r<112)&(b-np.maximum(g,r)>=np.where(c.max(2)<70,9,0))
def kimono(a,y,ka): # 着物と帯の色
    c=a[...,:3].astype(int); b,g,r=c[...,0],c[...,1],c[...,2]; return ((r>105)&(y>185))|(((~ka)|(y>385))&((r>58)|((y>360)&(g>.60*b+12)&(c.max(2)>50))))
yy,xx=np.mgrid[0:2500,0:2000]/2.; yy-=50; G={}
for v in 'bsrf':
    a=A[v]; ka,ho,al=[up(m) for m in me(v)]; near=cv2.dilate(al.astype(np.uint8),el({'b':161,'f':641}.get(v,201)))>0; m=ao(a)&near
    if v=='b':
        ob=((xx>637)|(xx<430))&(yy>372); m=(m|(ka&(a[...,3]>120)&(yy<385)))&~(ob&(cv2.dilate(ho.astype(np.uint8),el(9))>0)&~(ao(a)&(a[...,2]<60)))
        m&=~((xx>655)&(yy<172)); m&=yy<600; m&=~kimono(a,yy,ka)
    if v in 'sr':
        m=(m|(ka&(a[...,3]>120)))&(xx>470+np.clip((yy-150)/60,0,1)*55); m&=~(cv2.erode(ho.astype(np.uint8),el(15))>0)|(xx>640); m&=yy<(606 if v=='s' else 566); m&=~kimono(a,yy,ka)
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,el(5)); n,lb,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(lb,[i for i in range(1,n) if st[i,4]>1100]); G[v]=(a,m)
a,m=G['f']; b=A['b'][:,::-1].copy(); mb=G['b'][1][:,::-1]; b[...,:3]=(b[...,:3]*.93).astype(np.uint8) # 左は、後ろの絵を裏返して前から見た毛に
m=m&(xx>np.interp(yy,[205,255,308,361,437,520],[541,591,637,647,677,690])); o=b; m=mb; x_=np.stack([Q[:,0],Q[:,1]+50],1); fb,bc,_=raster(x_,-Q[:,2],F[HF],1000,1250); sz=np.where(fb>=0,(Q[:,2][F[HF][np.maximum(fb,0)]]*bc).sum(2),999.).astype(np.float32); sz=cv2.GaussianBlur(sz,(0,0),1.5); oku_=cv2.resize(sz,(2000,2500))>527 # 手前の結い髪の上には、かけない
w_=np.abs(xx-500); m=m&(oku_|(yy>188+18*(1-np.clip(w_/150,0,1)**2)+4*np.sin(xx*.21)+3*np.sin(xx*.083)))&(yy>172+6*np.sin(xx*.13))&~((w_<40)&(yy<204+5*np.sin(xx*.16))); n,lb,st,_=cv2.connectedComponentsWithStats((~m).astype(np.uint8)); m|=np.isin(lb,[i for i in range(1,n) if st[i,4]<500]); m&=~((w_<92)&(yy<190))
G['f']=(o,m)
for j,v in enumerate('fsbr'):
    a,m=G[v]; x0=X0['s' if v=='r' else v]; c=a[...,:3].copy(); bad=(~m).astype(np.uint8); _,lb=cv2.distanceTransformWithLabels(bad,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(m); t=np.zeros((lb.max()+1,2),int); t[lb[ys,xs]]=np.c_[ys,xs]; c=c[t[lb][...,0],t[lb][...,1]] # ふちの外へ髪の色をのばす
    M=np.float32([[PX/2,0,-x0*PX],[0,PX/2,(-50-YT)*PX]]); al_=cv2.GaussianBlur(m.astype(np.float32),(0,0),.7); r=np.dstack([cv2.warpAffine(c,M,(1024,1024),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE),(cv2.warpAffine(al_,M,(1024,1024))*255).astype(np.uint8)]); r[:3,:,3]=0; r[-3:,:,3]=0; r[:,:3,3]=0; r[:,-3:,3]=0; tile[(j//2)*1024:(j//2)*1024+1024,(j%2)*1024:(j%2)*1024+1024]=r
cv2.imwrite(S0+'sk/kami_aya.png',tile); al=tile[...,3:]/255.; cv2.imwrite(S0+'ev/w6.jpg',(tile[...,:3]*al+np.array([120,110,150])*(1-al)).astype(np.uint8)[:, :])
# 髪の本体：少しやせさせ、尖った先は短くして、絵の毛先に任せる
N=q['n']/127.; P2=P.copy(); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); w=(ss(1.52,1.36,P[:,1])*hz)[:,None]; P2-=N*np.array([1,.4,1])*.013*w; lo=1.14; k=hz&(P[:,1]<lo); P2[k,1]=lo-(lo-P2[k,1])*.72
Q2=np.stack([P2[:,0]/u+500,1200-P2[:,1]/u,cz-P2[:,2]/u],1); F=F[L[F[:,0]]!=6]; HF=hz[F].all(1); hf=F[HF]; uv0=uv.copy(); HF0=hf.copy()
kv,kf,kt,kn,ky=men(S0+'sk/kami_aya.png',Q2,hf,500,560,300,X0,step=10.,uki=6.,S=S,YT=YT,kata=.8,yoko=(0,86,0))
Pk=np.stack([(kv[:,0]-500)*u,(1200-kv[:,1])*u,(cz-kv[:,2])*u],1); hi=np.where(hz)[0]; ii=hi[cKDTree(P2[hz]).query(Pk)[1]]
yu=1200-P2[:,1]/u; su=cz-P2[:,2]/u; t_=(hz&(su<560))*ss(196,210,yu)*ss(262,244,yu); P2[:,2]-=.035*t_; e_=np.isin(L,(1,18))&(yu>600)&(yu<745); N[e_,1]*=.1; N[e_]/=np.linalg.norm(N[e_],axis=1,keepdims=True)+1e-9; q=q.copy(); q['n'][e_]=np.round(N[e_]*127); k8=(L==8)&(P[:,1]<1.42); hw_=ss(1.345,1.41,P[k8,1]); q=q.copy(); kk_=np.zeros((k8.sum(),4),np.uint8); kk_[:,0]=2; kk_[:,1]=1; w8=np.zeros((k8.sum(),4),np.uint8); w8[:,0]=np.round(hw_*255); w8[:,1]=255-w8[:,0]; q['k'][k8]=kk_; q['w'][k8]=w8; F=F[~((L[F[:,0]]==8)&(P[F][:,:,0].mean(1)>.098)&(P[F][:,:,1].mean(1)<1.37))] # 首の根元は胴に付ける
P2[k8,2]-=.010*ss(1.43,1.38,P[k8,1]); P2[k8,0]*=1-.05*ss(1.41,1.36,P[k8,1]); q['p']=np.round(P2/2*32767); q2=np.zeros(len(Pk),q.dtype); q2['p']=np.round(Pk/2*32767); q2['n']=np.round(kn*127); q2['s']=128; q2['k']=q['k'][ii]; q2['w']=q['w'][ii]; q2['a']=np.maximum(q['a'][ii],np.round(.30*ss(1.40,1.0,Pk[:,1])*255).astype(int)); q2['z']=54
im_=np.array(Image.open(S0+'sk/aya_n.png').convert('RGB')).astype(np.float32); m_=np.zeros(im_.shape[:2],np.uint8); cv2.fillPoly(m_,[t for t in np.round(uv0[HF0]*[im_.shape[1],im_.shape[0]]).astype(np.int32)],1) if 0 else [cv2.fillPoly(m_,[t],1) for t in np.round(uv0[HF0]*[im_.shape[1],im_.shape[0]]).astype(np.int32)]
r_,g_,b_=im_[...,0],im_[...,1],im_[...,2]; lu_=im_.mean(2); k_=((m_>0)&(b_-np.maximum(g_,r_)<26)&(lu_>34)&(r_<g_*1.22)).astype(np.float32); k_=cv2.GaussianBlur(k_,(0,0),3)[...,None]*(m_>0)[...,None]; im_=im_*(1-k_)+(np.array([16,44,112.])*np.clip(lu_/80,.4,1.5)[...,None])*k_; AYA=Image.fromarray(im_.clip(0,255).astype(np.uint8)); print('灰緑を髪の色へ',int((k_>.5).sum()))
print('髪の面',len(kf),'深さ',Pk.min(0).round(2),Pk.max(0).round(2)); F2=np.vstack([F,kf+len(q)]); uv=np.vstack([uv,kt]); h['kiri']=1; o=sys.argv[1] if len(sys.argv)>1 else PP
kaku(o+'/aya.bin',h,np.concatenate([q,q2]),F2,uv); AYA.save(o+'/aya.webp',quality=90,method=5); Image.fromarray(cv2.cvtColor(tile,cv2.COLOR_BGRA2RGBA)).save(o+'/aya_kami.webp',quality=90,method=5,exact=True)
