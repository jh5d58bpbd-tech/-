# 手：設定画の「力を抜いて下げた手」。指の通り道と太さは、設定画の左手（横と正面）をなぞって測った。色も設定画から直に写す
import numpy as np,cv2; from scipy.ndimage import map_coordinates; from skimage.measure import marching_cubes; import fast_simplification as fs; from scipy.interpolate import PchipInterpolator as I
U=1.72/2400; CX,CZ=293.,128.; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'
# 左手（画素。x 外向き、y 下、z 前）。各点 (x,y,z,太さ)
YB0=dict(hito=[(297,1262,162,13.8),(293,1294,164,12.8),(278,1328,158,11.2),(260,1357,144,6.6)],naka=[(309,1262,145,13.6),(306,1296,145,12.9),(289,1330,136,11.4),(268,1356,123,7)],kusu=[(317,1262,126,13.2),(314,1294,125,12.5),(298,1324,117,11.2),(277,1346,106,7)],
         ko=[(320,1258,107,12.6),(317,1288,105,11.6),(303,1312,98,10.2),(286,1330,90,6.4)],oya=[(272,1212,140,14),(260,1238,152,13),(251,1264,158,11.2),(243,1286,157,6.6)])
TE=[[(290,1180,150,21),(295,1262,162,15)],[(293,1180,132,22),(306,1264,146,16)],[(296,1180,116,21),(315,1264,126,15.5)],[(298,1180,100,18),(319,1258,106,13.5)],[(285,1185,140,19),(272,1212,140,14)],[(290,1200,138,19),(294,1244,146,17)]]
def nameraka(p): p=np.array(p,float); return I(np.arange(len(p)),p)(np.linspace(0,len(p)-1,3*(len(p)-1)+1))
YB={k:nameraka(p) for k,p in YB0.items()}
def cone(P,a,b): a,b=np.array(a,float),np.array(b,float); d=b[:3]-a[:3]; t=np.clip(((P-a[:3])@d)/(d@d),0,1); return np.linalg.norm(P-a[:3]-t[...,None]*d,axis=-1)-(a[3]+(b[3]-a[3])*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def oku(V): # 袖口のまんなかへ合わせる
    p=np.c_[abs(V[:,0])/U,(1.72-V[:,1])/U,V[:,2]/U]; b=p[p[:,1]>p[:,1].max()-22]; return (b.min(0)+b.max(0))/2
def katachi(side,V):
    st=1.8; x,y,z=np.arange(222,350,st),np.arange(1172,1384,st),np.arange(66,194,st); P=np.stack(np.meshgrid(x,y,z,indexing='ij'),-1); pa=None
    for a,b in TE: d=cone(P,a,b); pa=d if pa is None else smin(pa,d,12)
    fin=None
    for k,p in YB.items():
        d=None
        for a,b in zip(p[:-1],p[1:]): e=cone(P,a,b); d=e if d is None else smin(d,e,2.5)
        fin=d if fin is None else np.minimum(fin,d)
    f=smin(pa,fin,8); f=np.pad(f,1,constant_values=9); v,t,_,_=marching_cubes(f,0); w=(v-1)*st+[x[0],y[0],z[0]]; w=np.c_[w[:,0]*U,1.72-w[:,1]*U,w[:,2]*U]
    a,b,c=w[t[:,0]],w[t[:,1]],w[t[:,2]]; c0=w.mean(0); t=t if (((a-c0)*np.cross(b-c0,c-c0)).sum()>0) else t[:,::-1]; w,t=fs.simplify(w.astype(np.float32),t.astype(np.int32),target_count=2900,agg=3); w=w.astype(float)
    m=oku(V); w+=[(m[0]-CX)*U,0,(m[2]-CZ)*U]; print('手',side,m.round())
    if side=='R': w[:,0]*=-1; t=t[:,::-1]
    return w,t
def hada(v,x0,x1,y0,y1): # 設定画から手の肌だけを取り、まわりへ色をのばす
    a=cv2.imread(S+f'n9/R00_{v}.png')[...,::-1].astype(np.float32)/255; r,g,b=a[...,0],a[...,1],a[...,2]; m=((r-b>.10)&(r-g>.05)&(g/(r+.01)>.40)&(g>.17)).astype(np.uint8); k=np.zeros_like(m); k[y0:y1,x0:x1]=1; m=cv2.morphologyEx(m*k,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,l,s,_=cv2.connectedComponentsWithStats(m); m=(l==1+s[1:,4].argmax()).astype(np.uint8); m=cv2.erode(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)),np.ones((5,5),np.uint8)).astype(np.float32); o=a*m[...,None]; d=m>.5
    for q in(2,4,8,16,40):
        w=cv2.GaussianBlur(m,(0,0),q); f=cv2.GaussianBlur(a*m[...,None],(0,0),q)/(w[...,None]+1e-5); g_=~d&(w>.03); o[g_]=f[g_]; d|=g_
    o[~d]=[.82,.55,.44]; return o
at=lambda m,X,Y: np.stack([map_coordinates(m[...,c],[Y,X],order=1,mode='nearest') for c in range(3)],1)
def iro(q,n,VL,VR):
    q=q.copy()
    for V,g in((VL,q[:,0]>0),(VR,q[:,0]<0)): m=oku(V); q[g,0]-=np.sign(q[g,0])*(m[0]-CX)*U; q[g,2]-=(m[2]-CZ)*U
    s=np.sign(q[:,0]); p=np.c_[np.abs(q[:,0])/U,(1.72-q[:,1])/U,q[:,2]/U]; nn=np.c_[n[:,0]*s,-n[:,1],n[:,2]]
    yo=at(hada(3,505,640,1270,1382),701-p[:,2],p[:,1]); ma=at(hada(0,1230,1345,1200,1352),1000+p[:,0],p[:,1])
    wm=np.clip((nn[:,2]-.42)/.35,0,1)*np.clip((nn[:,2]*1.2-nn[:,0]*.6)/.5,0,1); wm=np.maximum(wm,(p[:,0]<272)*(p[:,1]<1296)*np.clip((nn[:,2]+.2)/.4,0,1)); wy=np.clip((nn[:,0]+.25)/.45,0,1)*(1-wm); wi=np.clip(1-wm-wy,0,1)
    D=np.sort(np.array([np.minimum.reduce([cone(p,a,b) for a,b in zip(P[:-1],P[1:])]) for P in YB.values()]),0); gap=(np.exp(-np.clip(D[1],0,99)/3.2)*np.clip((p[:,1]-1274)/16,0,1))[:,None]
    te=np.array([.80,.50,.41])*(1-gap*.55)+np.array([.46,.20,.18])*gap*.55; c=yo*wy[:,None]+ma*wm[:,None]+te*wi[:,None]; g2=gap*.35*(1-wy[:,None]*.7); c=c*(1-g2)+np.array([.50,.22,.19])*g2
    dn=np.clip((1262-p[:,1])/16,0,1)[:,None]*.34; return c*(1-dn)+np.array([.42,.22,.22])*dn # 袖口の影
