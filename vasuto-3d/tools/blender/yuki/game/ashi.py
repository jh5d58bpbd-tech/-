# 脚：設定画の四方向から左右のふちを読み、輪を重ねて形を起こす。単位は設定画の画素
import numpy as np,cv2,kutsu; from scipy.interpolate import PchipInterpolator as PI; from scipy.ndimage import map_coordinates,gaussian_filter1d; U=kutsu.U; S=kutsu.S
def T(a): a=np.array(a,float); p=PI(a[:,0],a[:,1:]); return lambda y: p(np.clip(y,a[0,0],a[-1,0]))
FR={'R':T([(1105,-205,30),(1170,-195,28),(1235,-187,22),(1350,-180,15),(1450,-148,5),(1500,-135,0),(1550,-120,1),(1600,-111,5),(1650,-104,8),(1750,-100,17),(1820,-98,33),(1900,-89,31),(1980,-68,22)]),
    'L':T([(1105,0,225),(1170,3,230),(1235,24,240),(1350,65,255),(1450,108,257),(1500,122,255),(1550,140,257),(1600,151,262),(1650,166,278),(1750,200,318),(1820,216,341),(1900,235,348),(1980,255,350)])}
SD={'R':T([(1105,-55,188),(1240,-42,185),(1300,-39,182),(1400,-28,170),(1500,-14,142),(1600,-16,120),(1650,-30,105),(1700,-46,87),(1750,-60,75),(1850,-79,60),(1900,-78,55),(1980,-65,45)]),
    'L':T([(1105,-60,190),(1250,-48,186),(1350,-44,176),(1400,-43,165),(1500,-38,131),(1600,-47,96),(1650,-62,78),(1700,-79,59),(1750,-95,43),(1850,-112,18),(1900,-113,5),(1980,-104,-15)])}
BK={'R':T([(1105,-215,5),(1250,-215,5),(1350,-205,0),(1450,-180,-10),(1500,-165,-15),(1600,-140,-18),(1650,-138,-22),(1700,-143,-25),(1800,-150,-20),(1900,-138,-20),(1980,-120,-35)]),
    'L':T([(1105,50,262),(1250,50,262),(1350,50,262),(1450,85,255),(1500,105,255),(1600,130,253),(1650,140,262),(1700,165,280),(1800,170,310),(1900,190,312),(1980,215,300)])}
YS=np.r_[np.arange(1105,1560,26),np.arange(1562,1720,13),np.arange(1722,1950,22),np.arange(1952,2056,13)].astype(float); N=32
def katachi(s):
    e=np.c_[FR[s](YS),SD[s](YS)]; e=gaussian_filter1d(e,1.,axis=0,mode='nearest'); th=np.arange(N)/N*2*np.pi; c,q_=np.cos(th),np.sin(th); f=lambda t:np.sign(t)*abs(t)**.94; x=((e[:,0]+e[:,1])/2)[:,None]+((e[:,1]-e[:,0])/2)[:,None]*f(q_); z=((e[:,2]+e[:,3])/2)[:,None]+((e[:,3]-e[:,2])/2)[:,None]*f(c)
    cx,cz,_=kutsu.C[s]; t=np.clip((YS-1960)/45,0,1)[:,None]; t=t*t*(3-2*t); r=np.hypot(x-cx,z-cz)+1e-6; g=1-t+t*np.minimum(50/r,1); x,z=cx+(x-cx)*g,cz+(z-cz)*g; y=np.broadcast_to(YS[:,None],x.shape); v=np.stack([x*U,1.72-y*U,z*U],-1).reshape(-1,3); q=np.arange(len(YS)*N).reshape(-1,N); j=np.roll(q,-1,1); return v,np.concatenate([np.stack([q[:-1],q[1:],j[1:]],-1).reshape(-1,3),np.stack([q[:-1],j[1:],j[:-1]],-1).reshape(-1,3)])
def iro(p,n,s):
    x,y,z=p[:,0]/U,(1.72-p[:,1])/U,p[:,2]/U; y=np.minimum(y,1990); im=[cv2.imread(S+f'n9/R00_{v}.png')[...,::-1].astype(np.float32)/255 for v in(0,1,2,3)]; at=lambda m,X,Y: np.stack([map_coordinates(m[...,c],[Y,X],order=1,mode='nearest') for c in range(3)],1)
    f,d,b=FR[s](y),SD[s](y),BK[s](y); t=np.clip(2*(x-f[:,0])/(f[:,1]-f[:,0])-1,-.86,.86); u=np.clip(2*(z-d[:,0])/(d[:,1]-d[:,0])-1,-.86,.86); m=lambda e,t:(e[:,0]+e[:,1])/2+(e[:,1]-e[:,0])/2*t
    yf=np.maximum(y,1172); c0=at(im[0],1000+m(f,t),yf); yb=np.maximum(y,1262); c2=at(im[2],830-m(BK[s](yb),t),yb); ys=np.maximum(y,1385); Z=m(SD[s](ys),u); c1=at(im[1],944+Z,ys) if s=='R' else at(im[3],701-Z,ys); c1=c1*(1-.45*np.clip((1330-y)/150,0,1))[:,None]
    wf=np.clip((n[:,2]-.42)/.3,0,1); wb=np.clip((-n[:,2]-.42)/.3,0,1); return c1*(1-wf-wb)[:,None]+c0*wf[:,None]+c2*wb[:,None]
