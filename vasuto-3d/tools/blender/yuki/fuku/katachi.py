# ユキの上着の形：設定画の四方向から読んだ寸法（絵の画素、x は 1000 が中央、y は下向き、z は前）で組み立てる
import numpy as np,sys; from scipy.interpolate import PchipInterpolator as PI; from skimage.measure import marching_cubes; from scipy.ndimage import gaussian_filter
ST=float(next((a[3:] for a in sys.argv if a[:3]=='st='),3)); U=1.72/2400
x=np.arange(640,1460,ST,dtype=np.float32); y=np.arange(320,1270,ST,dtype=np.float32); z=np.arange(-290,270,ST,dtype=np.float32)
X,Y,Z=np.meshgrid(x,y,z,indexing='ij',sparse=True)
def sl(T,n,Yq=None): # 高さごとの楕円の筒
    T=np.array(T,float); yy=y; c=lambda k: PI(T[:,0],T[:,k],extrapolate=True)(np.clip(yy,T[0,0],T[-1,0])).astype(np.float32)[None,:,None]; x0,x1,z0,z1=[c(k) for k in(1,2,3,4)]; a,b=(x1-x0)/2,(z1-z0)/2; dx,dz=X-(x0+x1)/2,Z-(z0+z1)/2; r=np.sqrt(dx**2+dz**2)+1e-3; ro=((np.abs(dx)/a)**n+(np.abs(dz)/b)**n)**(1/n)+1e-4; f=(1-1/ro)*r
    return np.maximum(f,np.maximum(T[0,0]-Y,Y-T[-1,0])).astype(np.float32),dx,dz,a,b
su=lambda a,b,k: (lambda h: a*(1-h)+b*h-k*h*(1-h))(np.clip(.5+.5*(a-b)/k,0,1))   # なめらかな足し算
sm=lambda t: (lambda q:q*q*(3-2*q))(np.clip(t,0,1)); band=lambda a,b,c,d: sm((Y-a)/(b-a))*sm((d-Y)/(d-c))
rdg=lambda t: 1-np.abs(np.sin(t))**.8   # とがった折れ
# 胴
torso,dx,dz,a,b=sl([(392,975,1075,-70,45),(415,945,1108,-86,62),(440,912,1150,-100,80),(475,884,1190,-112,102),(520,866,1212,-119,126),(600,852,1226,-118,160),(700,850,1223,-110,188),(800,852,1217,-104,202),(880,842,1224,-104,211),(960,816,1240,-124,219),(1060,786,1250,-160,229),(1150,772,1254,-176,234),(1235,762,1258,-184,238)],2.35)
torso+=-3.2*band(740,820,900,1000)*rdg((Y+.25*np.abs(dx)+9*np.sin(X/37))/27)*sm((np.abs(dx)-70)/70)-2.2*band(960,1050,1300,1400)*np.sin(X/31+Y/160+.8*np.sin(Z/50))*sm((np.abs(dx)-60)/80)
hem=1160+(230-Z)*.10; shell=np.maximum(torso,-(torso+11)); torso=np.where(Y>1120,np.maximum(shell,Y-hem),torso)
# 袖
ctr={}
def sleeve(T,sg):
    T_=np.array(T,float); ctr[sg]=np.stack([PI(T_[:,0],(T_[:,a_]+T_[:,a_+1])/2)(np.clip(y,T_[0,0],T_[-1,0])) for a_ in(1,3)],1)
    f,dx,dz,a,b=sl(T,2.15); p=dx*sg
    w1=band(760,850,960,1012); w2=band(520,620,740,850); f=f-w1*(9*rdg((Y+.30*dz+.12*p+10*np.sin(dz/33))/25)-3.5)-w2*3.6*rdg((Y-.55*dz+8*np.sin(p/24))/41)-band(560,700,900,960)*2.*np.sin((Y*.6+dz)/23)
    return f
aL=sleeve([(424,1196,1222,-14,16),(429,1174,1256,-38,40),(440,1150,1284,-60,58),(458,1140,1306,-76,70),(485,1145,1322,-88,79),(550,1172,1343,-98,87),(620,1192,1360,-103,89),(700,1206,1386,-97,92),(780,1210,1402,-89,96),(860,1214,1411,-85,105),(940,1222,1417,-76,121),(985,1236,1408,-64,131),(1012,1247,1388,-48,138),(1030,1249,1384,-40,142),(1100,1244,1365,-2,157),(1160,1239,1354,22,167),(1244,1231,1344,54,180)],1)
aR=sleeve([(430,856,884,-14,10),(436,828,912,-38,30),(448,806,934,-60,44),(468,792,942,-78,54),(498,785,932,-90,61),(550,784,916,-106,66),(620,776,900,-108,68),(700,760,872,-106,68),(780,742,862,-107,72),(860,724,854,-108,78),(940,702,836,-92,94),(985,692,818,-76,104),(1012,694,804,-56,112),(1030,692,800,-46,116),(1100,680,786,-14,134),(1160,674,777,6,143),(1244,684,777,42,154)],-1)
# フード：首のうしろを回る輪と、背中へ垂れる袋
hx,hz=X-1024,Z+52; th=np.arctan2(hx,-hz); rx,rz=158,104; q=np.sqrt((hx/rx)**2+(hz/rz)**2)+1e-4; rr=np.sqrt(hx**2+hz**2); d1=(1-1/q)*rr; at=np.abs(th)/np.pi; yc=408+30*sm((at-.45)/.35)-8*np.cos(th); d2=Y-yc; tr=50-24*sm((at-.42)/.40); ang=np.arctan2(d2,d1); ring=np.sqrt((d1)**2+(d2*.86)**2)-tr
ring+=-4.6*rdg(ang*2.1+1.0*np.sin(th*2.2)+.4*np.sin(th*7))-1.6*np.sin(ang*7+2*np.sin(th*3)); ring=np.where(at>.86,ring+ (at-.86)*400,ring)
bx,by,bz=(X-1024)/196,(Y-(462+.0*X))/98,(Z+168)/76; ro=np.sqrt(np.abs(bx)**2.5+np.abs(by)**2.3+np.abs(bz)**2.2)+1e-4; bag=(1-1/ro)*70; fo=np.sqrt((X-1024)**2*.45+(Y-300)**2); bag+=(-6.5*rdg(fo/27+.7*np.sin(X/52)+.25*np.sin(Z/20))-2.6*rdg(fo/11+1.1*np.sin(X/38+1)))*sm((Y-372)/50)+3.*np.exp(-((np.abs(X-1024)-62-(Y-400)*.12)/2.6)**2)
hood=su(ring,bag,34); inner=np.sqrt((hx/118)**2+((Z+42)/78)**2); hood=np.maximum(hood,np.where(Y<440,(1-inner)*70,-99))
# 襟
cx,cz=1016,-6; e=np.sqrt(((X-cx)/(76+(430-Y)*.10))**2+((Z-cz)/(70+(430-Y)*.10))**2)+1e-4; cd=(1-1/e)*np.sqrt((X-cx)**2+(Z-cz)**2); top=372-14*np.clip((-Z)/60,-1,1)+16*np.exp(-((X-1016)/20)**2)*(Z>0); collar=np.maximum(np.abs(cd)-6,np.maximum(top-Y,Y-452))
# 袖のベルト（革）と、袖口の段
t_=(Y+.092*Z); bl=lambda yc,w: sm((w-np.abs(t_-yc))/2.2+.5)
for k_ in(0,1):
    q_=5.2*bl(1032,12.5)+4.6*bl(1122,7.5)+2.*bl(1105,5)-2.5*bl(1171,2.)
    if k_==0: aL=aL-q_
    else: aR=aR-q_
body=su(su(torso,aL,38*np.clip((620-Y)/120,.25,1)),aR,38*np.clip((620-Y)/120,.25,1)); pip=np.abs(np.minimum(aL,aR)-torso); lab=np.where(np.minimum(aL,aR)<torso,np.where(X>1020,1,2),0).astype(np.int8)
if __name__=='__main__':
    o={}
    for n,f in(('body',body),('hood',hood),('collar',collar)):
        f=gaussian_filter(np.broadcast_to(f,(len(x),len(y),len(z))).astype(np.float32),.8); v,t,_,_=marching_cubes(f,0); i=np.round(v).astype(int); g=np.stack(np.gradient(f),-1)[tuple(i.T)] if 0 else None
        p=v*ST+[x[0],y[0],z[0]]; w=np.c_[(p[:,0]-1000)*U,1.72-p[:,1]*U,p[:,2]*U]; a,b_,c=w[t[:,0]],w[t[:,1]],w[t[:,2]]; vol=(a*np.cross(b_,c)).sum()/6; t=t if vol>0 else t[:,::-1]; o[n+'_v'],o[n+'_f']=w.astype(np.float32),t.astype(np.int32); print(n,len(v),len(t))
        if n=='body': ii=tuple(np.minimum(i,np.array(lab.shape)-1).T); o['lab']=lab[ii]; o['pip']=pip[ii]
    np.savez('katachi.npz',**o,cy=y,cL=ctr[1],cR=ctr[-1])
