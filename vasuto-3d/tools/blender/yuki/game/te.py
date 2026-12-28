# 手：設定画の「力を抜いて下げた手」。手のひら・四本の指（二か所で曲がる）・親指を、丸い棒のつながりで作る
import numpy as np; from scipy.ndimage import gaussian_filter; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes; import fast_simplification as fs
U=1.72/2400; O=np.array([291.,0,106.])
# 左手（画素。x 外向き、y 下、z 前）。各点 (x,y,z,太さ)
YB=dict(hito=[(306,1262,140,13.4),(320,1290,145,12.6),(315,1320,144,11.2),(298,1343,138,8.8)],naka=[(309,1264,119,13.6),(323,1293,121,12.6),(318,1326,119,11.2),(300,1352,113,8.8)],kusu=[(307,1262,98,13),(320,1288,97,12),(315,1318,95,10.6),(299,1341,91,8.4)],ko=[(302,1256,79,12),(313,1279,75,11),(309,1302,73,9.6),(297,1320,71,7.6)],
        oya=[(286,1222,132,14),(271,1243,149,12.8),(258,1268,158,10.8),(251,1290,158,8.2)])
TE=[[(291,1180,104,21),(292,1206,105,20)],[(292,1206,105,19),(302,1262,136,13)],[(294,1206,104,19),(305,1264,118,14)],[(294,1206,102,19),(303,1262,99,13.5)],[(292,1206,99,18),(298,1256,83,12)],[(284,1214,118,17),(272,1243,146,13)]]
def nameraka(p):
    from scipy.interpolate import PchipInterpolator as I
    p=np.array(p,float)
    return I(np.arange(len(p)),p)(np.linspace(0,len(p)-1,3*(len(p)-1)+1))
YB0=YB; YB={k:nameraka(p) for k,p in YB0.items()}
def cone(P,a,b): a,b=np.array(a,float),np.array(b,float); d=b[:3]-a[:3]; t=np.clip(((P-a[:3])@d)/(d@d),0,1); return np.linalg.norm(P-a[:3]-t[...,None]*d,axis=-1)-(a[3]+(b[3]-a[3])*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def oku(V): # 袖口のまんなかへ合わせる
    p=np.c_[abs(V[:,0])/U,(1.72-V[:,1])/U,V[:,2]/U]; b=p[p[:,1]>p[:,1].max()-22]; return (b.min(0)+b.max(0))/2
def katachi(side,V):
    st=2.; x,y,z=np.arange(225,352,st),np.arange(1168,1372,st),np.arange(58,176,st); P=np.stack(np.meshgrid(x,y,z,indexing='ij'),-1); pa=None
    for a,b in TE: d=cone(P,a,b); pa=d if pa is None else smin(pa,d,9)
    fin=None
    for k,p in YB.items():
        d=None
        for a,b in zip(p[:-1],p[1:]): e=cone(P,a,b); d=e if d is None else smin(d,e,2.5)
        fin=d if fin is None else np.minimum(fin,d)
    f=smin(pa,fin,7); f=np.pad(f,1,constant_values=9); v,t,_,_=marching_cubes(f,0); w=(v-1)*st+[x[0],y[0],z[0]]; w=np.c_[w[:,0]*U,1.72-w[:,1]*U,w[:,2]*U]
    a,b,c=w[t[:,0]],w[t[:,1]],w[t[:,2]]; c0=w.mean(0); t=t if (((a-c0)*np.cross(b-c0,c-c0)).sum()>0) else t[:,::-1]; w,t=fs.simplify(w.astype(np.float32),t.astype(np.int32),target_count=2300,agg=3); w=w.astype(float)
    m=oku(V); d=[(m[0]-291)*U,0,(m[2]-106)*U*.8]; w+=d; print('手',side,m.round())
    if side=='R': w[:,0]*=-1; t=t[:,::-1]
    return w,t
def iro(q,n,VL,VR):
    q=q.copy()
    for V,g in((VL,q[:,0]>0),(VR,q[:,0]<0)): m=oku(V); q[g,0]-=np.sign(q[g,0])*(m[0]-291)*U; q[g,2]-=(m[2]-106)*U*.8
    # 設定画の手の色：地は桃がかった肌、指のすき間と手のひらは赤く沈み、関節と指先はほんのり赤い、親指と甲は明るい
    s=np.sign(q[:,0]); p=np.c_[np.abs(q[:,0])/U,(1.72-q[:,1])/U,q[:,2]/U]; nn=np.c_[n[:,0]*s,-n[:,1],n[:,2]]; c=np.tile([.86,.60,.49],(len(q),1)); D=[]
    for k,P in YB.items(): D.append(np.minimum.reduce([cone(p,a,b) for a,b in zip(P[:-1],P[1:])]))
    D=np.sort(np.array(D),0); low=np.clip((p[:,1]-1262)/14,0,1); gap=np.exp(-np.clip(D[1],0,99)/3.8)*low; c=c*(1-gap[:,None]*.80)+np.array([.50,.20,.17])*gap[:,None]*.80
    palm=np.clip((-nn[:,0]-.1)/.6,0,1)[:,None]*.42; c=c*(1-palm)+np.array([.78,.42,.34])*palm; top=np.clip((nn[:,0]*.7+nn[:,2]*.45-.35)/.6,0,1)[:,None]*.38; c=c*(1-top)+np.array([.94,.72,.60])*top
    for k,P in YB0.items():
        for j,(w_,r_) in enumerate(((.24,9),(.10,10),(.22,9))):
            a=np.array(P[min(j+(k!='oya')*0,2)+(1 if j==2 else 0)]); g=np.exp(-((p-a[:3])**2).sum(1)/(2*(r_+3)**2))[:,None]*w_*np.clip(nn[:,0]+.4,0,1)[:,None]; c=c*(1-g)+np.array([.90,.50,.42])*g
        a,b=np.array(P[-2][:3],float),np.array(P[-1],float); ax=b[:3]-a; ax/=np.linalg.norm(ax); up=np.array([1.,0,0]) if k!='oya' else np.array([.55,0,.83]); up=up-ax*(up@ax); up/=np.linalg.norm(up); sd=np.cross(ax,up); r=p-(b[:3]-ax*1.); e=np.sqrt(((r@ax)/6.2)**2+((r@sd)/4.9)**2); g=(np.clip((1-e)/.25,0,1)*np.clip((nn@up-.3)/.25,0,1))[:,None]; c=c*(1-g*.75)+np.array([1.,.80,.74])*g*.75 # 爪
    dn=np.clip((p[:,1]-1215)/-22+.4,0,1)[:,None]*.55; c=c*(1-dn)+np.array([.42,.22,.22])*dn; return c # 袖口の影
