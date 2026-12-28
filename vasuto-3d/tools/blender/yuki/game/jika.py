# 高精細にした設定画を、一画素ずつ直に写す：どの絵がどれだけ見えているかは iro.npz の点から借りる
import numpy as np,cv2; from scipy.spatial import cKDTree; from scipy.ndimage import map_coordinates; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; U=1.72/2400
im=[cv2.imread(S+f'n9/R00_{v}.png')[...,::-1].astype(np.float32)/255 for v in range(4)]
at=lambda m,X,Y: np.stack([map_coordinates(m[...,c],[Y,X],order=1,mode='nearest') for c in range(3)],1)
def _ke(v): # 服にかかった髪（明るく色のない画素）
    a=im[v]; mn,mx=a.min(2),a.max(2); m=((mn>.43)&(mx-mn<.30)).astype(np.uint8); m[1000:]=0; m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2))); n,l,st,_=cv2.connectedComponentsWithStats(m); k=np.isin(l,1+np.where(st[1:,4]>60)[0]).astype(np.uint8); return cv2.GaussianBlur(cv2.dilate(k,np.ones((9,9))).astype(np.float32),(0,0),1.5)[...,None]
KE=[_ke(v)*(v in(0,1,3)) for v in range(4)]
def _mune(): # 正面の胸：長い髪がかかった所を広めに外し、布の色だけを四方からのばして埋める
    a=im[0]; mn,mx=a.min(2),a.max(2); m=((mn>.44)&(mx-mn<.22)).astype(np.uint8); m[:395]=0; m[830:]=0; m[:,:800]=0; m[:,1165:]=0; n,l,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(l,1+np.where(st[1:,4]>40)[0]).astype(np.uint8); m=cv2.dilate(m,np.ones((9,9))); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((13,13))).astype(np.float32); cv2.fillPoly(m,[np.array([(1098,735),(1098,715),(1160,672),(1175,672),(1175,745)],np.int32)],0) # 金の縁取りは絵のまま残す
   
    g=1-m; g[:,:790]=0; g[:,1175:]=0; g[:385]=0; r=a[...,0]>a[...,2]*1.05; g[r]=0; f=np.zeros_like(a); w=np.zeros(m.shape,np.float32)
    for s in(6,14,30,70): b=cv2.GaussianBlur(g,(0,0),s*.55,sigmaY=s*1.5); c=cv2.GaussianBlur(a*g[...,None],(0,0),s*.55,sigmaY=s*1.5)/(b[...,None]+1e-6); t=(1-w)*np.clip(b*5,0,1); f+=c*t[...,None]; w+=t
    f=cv2.GaussianBlur(f/(w[...,None]+1e-6),(0,0),5); rn=np.random.default_rng(3).normal(size=m.shape).astype(np.float32); f*=(1+.02*cv2.GaussianBlur(rn,(0,0),1)*3)[...,None]; return f,cv2.GaussianBlur(m,(0,0),5)[...,None]
MU=_mune(); cv2.imwrite(S+'ev/mune.jpg',np.hstack([im[0],im[0]*(1-MU[1])+MU[0]*MU[1]])[330:900,:,::-1]*255)
def mune(q,n,c):
    x,y=q[:,0]/U+1000,(1.72-q[:,1])/U; g=(np.clip((n[:,2]-.15)/.3,0,1)*np.clip((y-395)/20,0,1)*np.clip((835-y)/20,0,1))*at1(MU[1],x,y); return c*(1-g[:,None])+at(MU[0],x,y)*g[:,None]
FX=[lambda x,z:x/U+1000,lambda x,z:z/U+944,lambda x,z:830-x/U,lambda x,z:701-z/U]
at1=lambda m,X,Y: map_coordinates(m[...,0],[Y,X],order=1,mode='nearest')
def utsusu(q,V,wv,mx,cf,old,P=2.2,ke=0):
    d,j=cKDTree(V).query(q,k=4,workers=4); w=1/(d+.0004)**2; w/=w.sum(1,keepdims=True); W=(wv[j]*w[...,None]).sum(1); m=(mx[j]*w).sum(1)+(q[:,0]-(V[j,0]*w).sum(1))*np.sign(-1.); k=(cf[j]*w).sum(1)
    y=(1.72-q[:,1])/U; W=np.maximum(W,0)**P; T0=W.sum(1)+1e-9
    if ke:
        for i in range(6): v=(0,1,2,3,0,2)[i]; W[:,i]*=1-at1(KE[v],FX[v](q[:,0] if i<4 else m,q[:,2]),y)
        k=k*np.clip(W.sum(1)/T0*1.5,0,1)
    T=W.sum(1); W/=T[:,None]+1e-9; c=np.zeros((len(q),3))
    for i in range(6): g=W[:,i]>.01; v=(0,1,2,3,0,2)[i]; X=FX[v](q[g,0] if i<4 else m[g],q[g,2]); c[g]+=W[g,i:i+1]*at(im[v],X,y[g])
    a=(np.clip((k-.35)/.4,0,1)*(T>1e-7))[:,None]; return old*(1-a)+c*a,a[:,0]
def taba(n,hh,wd,rg):
    # 設定画の長い髪を、流れに沿ってまっすぐにのばして切り出す
    from scipy.interpolate import PchipInterpolator as PI
    C=dict([(2,[(150,820),(250,834),(330,865),(400,930),(500,1010),(600,1052),(700,1115),(800,1172),(900,1202),(1000,1215),(1130,1225)]),(1,[(150,810),(250,836),(330,779),(400,682),(500,614),(600,576),(700,552),(800,544),(900,549),(1000,572),(1130,582)]),(3,[(150,800),(250,809),(330,866),(400,963),(500,1031),(600,1069),(700,1093),(800,1101),(900,1096),(1000,1073),(1130,1063)])]); HW=[(150,70),(250,95),(400,95),(600,105),(800,95),(1000,70),(1130,50)]
    v=(2,1,3)[n%3]; f=PI(*np.array(C[v],float).T); h=PI(*np.array(HW,float).T); a=np.linspace(-.62,.62,4)[n//3%4]+rg.normal(0,.05); y=np.linspace(170,1110,hh); x=f(y)+a*h(y); dx=np.gradient(x,y); L=np.hypot(1,dx); o=(np.arange(wd)+.5)/wd-.5; W=54*(1-.25*np.linspace(0,1,hh)); X=x[:,None]+o[None]*W[:,None]/L[:,None]; Y=y[:,None]-o[None]*(W*dx/L)[:,None]
    c=at(im[v],X.ravel(),Y.ravel()).reshape(hh,wd,3).astype(np.float32); mn,mx=c.min(2),c.max(2); bad=((mx<.50)|((mx-mn)>.34)|((c[...,2]-c[...,0]>.13)&(mx<.8))).astype(np.uint8); bad=cv2.dilate(bad,np.ones((7,7))); g=1-bad.astype(np.float32); o=c.copy(); d=g>.5
    for s_ in(3,8,20,60): # 髪でない所は、流れの向きに沿ってまわりの毛の色でうめる
        b=cv2.GaussianBlur(c*g[...,None],(0,0),s_*.5,sigmaY=s_*2.5)/(cv2.GaussianBlur(g,(0,0),s_*.5,sigmaY=s_*2.5)[...,None]+1e-4); q_=(~d)&(cv2.GaussianBlur(g,(0,0),s_*.5,sigmaY=s_*2.5)>.04); o[q_]=b[q_]; d|=q_
    o[~d]=[.82,.80,.86]; return o
