# 設定画の四方向の塗りを、立体の点へそのまま写す（隠れた所と髪のかかった所は除く）→ iro.npz
import sys,numpy as np,cv2,scipy.sparse as sp; from scipy.ndimage import gaussian_filter,map_coordinates
sys.path.insert(0,'../h5'); from ko import raster,vnorm,S
U=1.72/2400; k=np.load('katachi.npz'); q=np.load(S+'n9/low_00.npz'); nm=[str(a) for a in q['names']]
def sub(P,F): # 面を四つに割る
    e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); ue,i=np.unique(e,axis=0,return_inverse=True); i=i.ravel(); n=len(F); m=len(P)+i; a,b,c=m[:n],m[n:2*n],m[2*n:]; return np.vstack([P,P[ue].mean(1)]),np.vstack([np.c_[F[:,0],a,c],np.c_[a,F[:,1],b],np.c_[c,b,F[:,2]],np.c_[a,b,c]])
def lap(n,F): e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.csr_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)); A.data[:]=1; return sp.diags(1/np.asarray(A.sum(1)).ravel().clip(1))@A
y0=(1.72-q['P'][:,1])/U; pt=q['part']; M={}
for n,sel in(('pack',pt==nm.index('pack')),('legs',np.isin(pt,[nm.index('legR'),nm.index('legL')])),('hands',np.isin(pt,[nm.index('armR'),nm.index('armL')])&(y0>1226))):
    F=q['F'][sel[q['F']].all(1)]; P,i=np.unique(np.round(q['P'][F.ravel()],6),axis=0,return_inverse=True); F=i.reshape(-1,3); F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])]
    for r in range(2):
        P,F=sub(P,F); A=lap(len(P),F)
        for _ in range(4 if n!='hands' else 2): P=P+.55*(A@P-P); P=P-.57*(A@P-P)
    M[n]=(P,F.astype(np.int32))
for n in('body','hood','collar'): M[n]=(k[n+'_v'].astype(float),k[n+'_f'])
hd=np.load('../h5/yuki_head.npz'); names=list(M); al=np.vstack([M[n][0] for n in names]+[hd['v']]); of=np.cumsum([0]+[len(M[n][0]) for n in names]); fa=np.vstack([M[n][1]+o for n,o in zip(names,of)]+[hd['f']+of[-1]])
VW=[(lambda p:p[:,0]/U+1000,2,1),(lambda p:p[:,2]/U+944,0,-1),(lambda p:830-p[:,0]/U,2,-1),(lambda p:701-p[:,2]/U,0,1)]
N=np.vstack([vnorm(*M[n]) for n in names]); P=al[:of[-1]]; j0=names.index('body'); yb=(1.72-P[:,1])/U; cL,cR=[np.interp(yb,k['cy'],k[a][:,0]) for a in('cL','cR')]; lab=np.zeros(len(P),int); lab[of[j0]:of[j0+1]]=k['lab']; Mx=P.copy(); Mx[:,0]=(np.where(lab>0,cL+cR,np.where(yb<560,2048,np.interp(yb,[600,1150],[2076,2026])))-(P[:,0]/U+1000)-1000)*U; Mx[:,0]=np.where(np.arange(len(P))<of[2],P[:,0],Mx[:,0]) # 左右を写した場所（鞄と脚は使わない）
P2=np.zeros((len(P),3)); W2=np.zeros(len(P)); NP=3.5; slv=lab_=None; acc=np.zeros((len(P),3)); W=np.zeros(len(P)); best=np.zeros(len(P)); WV=np.zeros((len(P),6))
TR=[lambda x,y:(x+560,y+250)]+[(lambda o:(lambda x,y:(1.28*x+o,250+1.28*y)))(o) for o in(480,-620,-1720)]
HZ=[[(1,[(-300,-200),(560,-200),(560,20),(470,90),(388,150),(360,235),(322,330),(300,420),(290,520),(268,620),(215,740),(150,800),(-300,860)]),(0,[(440,0),(640,0),(620,140),(575,230),(545,330),(545,420),(560,640),(500,600),(445,420),(440,250),(455,130)]),(1,[(380,-200),(640,-200),(640,40),(560,112),(520,122),(486,140),(440,120),(400,130),(380,150)])],
 [(0,[(415,-40),(640,-40),(620,440),(500,440),(478,300),(425,180)]),(0,[(-50,-40),(430,-40),(415,95),(330,80),(215,105),(170,240),(105,330),(118,600),(-50,600)])],
 [(1,[(900,-60),(1118,-60),(1128,78),(1165,170),(1192,250),(1244,325),(1256,400),(1330,500),(1392,640),(1500,760),(1800,760),(1800,-60)]),(0,[(900,-60),(1130,-60),(1130,85),(950,70)])],
 [(0,[(1690,-40),(1890,-40),(1852,100),(1800,170),(1768,260),(1725,430),(1690,430)]),(0,[(1870,-40),(2400,-40),(2400,720),(2150,600),(2152,380),(2105,250),(2085,140),(2010,78),(1900,62)])]]
for i,(fx,ax,sg) in enumerate(VW):
    im=cv2.imread(S+f'n9/R00_{i}.png').astype(np.float32); b,g,r=[im[...,c] for c in range(3)]; mn=im.min(2); mx=im.max(2)
    lt=(((mn>112)&(mx-mn<95))|((r>150)&(b>125)&(g>95)))&~((r-b)>45); hair=np.zeros(b.shape,np.uint8)
    for hard,Q in HZ[i]: # 髪のある範囲（手で囲んだもの）。hard は丸ごと、そうでない所は明るい画素だけ
        t=np.zeros_like(hair); cv2.fillPoly(t,[np.array([TR[i](*a_) for a_ in Q],np.int32)],1); hair|=t if hard else cv2.dilate((t&lt).astype(np.uint8),np.ones((9,9)))
    np.save(f'hair_{i}.npy',hair)
    hz=gaussian_filter(cv2.dilate(hair,np.ones((19,19) if i==0 else (13,13))).astype(np.float32),3); bg=(np.abs(im-cv2.GaussianBlur(im[:40,:40],(0,0),9).mean((0,1)))).max(2)<16
    p2=np.stack([fx(al),(1.72-al[:,1])/U],1); d=al[:,ax]*sg; f2=fa if True else fa; _,_,zb=raster(p2,d,f2,2000,2400); _,_,zc=raster(p2,d,f2[:,::-1],2000,2400); zb=np.maximum(zb,zc); zb=cv2.erode(zb,np.ones((3,3)))
    c=p2[:of[-1]]; yx=[c[:,1],c[:,0]]; s=lambda a,o=1: map_coordinates(a,yx,order=o,mode='nearest'); vis=np.clip(1-(s(zb)-d[:of[-1]]-.006)/.006,0,1); nn=np.clip(N[:,ax]*sg,0,1); inside=1-gaussian_filter(bg.astype(np.float32),2)
    w=nn**NP*vis*np.clip(1-s(hz)*2,0,1)*np.clip(s(inside)*1.6-.6,0,1); col=np.stack([s(im[...,c_]) for c_ in(2,1,0)],1)/255.
    if i in(0,2): # 髪で隠れた側：見えている反対側を鏡に写す
        cm=np.stack([fx(Mx),(1.72-Mx[:,1])/U],1); ym=[cm[:,1],cm[:,0]]; s_=lambda a: map_coordinates(a,ym,order=1,mode='nearest'); wm=nn**NP*vis*np.clip(1-s_(hz)*2,0,1)*np.clip(s_(inside)*1.6-.6,0,1)*((np.arange(len(P))>=of[3])&((i==2)|(lab>0)|(np.arange(len(P))>=of[4]))); WV[:,4+i//2]=wm; P2+=wm[:,None]*np.stack([s_(im[...,c_]) for c_ in(2,1,0)],1)/255.; W2+=wm
    w=w*np.where(lab>0,.35 if i in(0,2) else 2.5,1.); acc+=w[:,None]*col; W+=w; WV[:,i]=w
g_=np.clip(1-W/.05,0,1)*.8; acc+=g_[:,None]*P2; W+=g_*W2; WV[:,4:]*=g_[:,None]
o={}
for j,n in enumerate(names):
    s_=slice(of[j],of[j+1]); w=W[s_]; c=acc[s_]/(w[:,None]+1e-6); cf=np.clip((w-.02)/.10,0,1); A=lap(len(w),M[n][1]); x=c*cf[:,None]; z=cf.copy()
    x0,z0=x.copy(),z.copy()
    for _ in range(400): # 写らなかった所へ、まわりの色を広げる
        a=(1-cf)[:,None]; x=x0+a*(A@x); z=z0+(1-cf)*(A@z)
    pr=dict(hood=(.07,.33,.42),collar=(.16,.18,.29),body=(.19,.24,.38),pack=(.17,.19,.33),legs=(.33,.30,.52),hands=(.80,.55,.45))[n]; x=x+.03*np.array(pr); z=z+.03
    f=x/(z[:,None]+1e-5); f[z<1e-4]=np.average(c,0,cf+1e-9); o[n+'_v'],o[n+'_f'],o[n+'_c'],o[n+'_w']=M[n][0].astype(np.float32),M[n][1],f.clip(0,1).astype(np.float32),cf.astype(np.float32); o[n+'_wv']=WV[s_].astype(np.float32); o[n+'_mx']=Mx[s_,0].astype(np.float32); print(n,len(w),'写った割合',cf.mean().round(2))
np.savez('iro.npz',**o)
