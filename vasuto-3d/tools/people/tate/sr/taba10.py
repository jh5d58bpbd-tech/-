# 長い髪の束（作り直し）：水彩の設定画の流れる髪を、流れの線に沿って伸ばす。網目になるので、線の拡大器は使わない
# → vasuto-tomori/src/ji/mayoi_taba.webp（束4本、根もとが上）   python taba10.py 設定画.jpg 確かめる絵.jpg
import cv2,numpy as np,sys
from scipy.ndimage import gaussian_filter1d
from PIL import Image
A=cv2.imread(sys.argv[1]); H,W=1024,256
a=lambda P:[(x/3+20,y/3+840) for x,y in P]; b=lambda P:[((x-600)/3+410,y/3+840) for x,y in P]; c_=lambda P:[((x-1260)/3.143+980,y/3.143+860) for x,y in P]
S=[(b([(735,90),(790,250),(865,430),(930,600),(975,780),(960,950),(900,1080)]),(17,20,24,26,26,24,18)),
   (a([(400,80),(350,240),(280,420),(215,600),(180,760),(170,880)]),(16,20,22,23,20,16)),
   (c_([(1440,130),(1452,250),(1490,400),(1545,540),(1600,660)]),(24,26,24,20,16)),
   (b([(715,60),(775,200),(860,370),(950,540),(1020,690),(1050,840)]),(13,16,18,18,17,13))]
O=[]
for n,(P,wd) in enumerate(S):
    P=np.array(P,float); t=np.linspace(0,len(P)-1,H); c=np.stack([gaussian_filter1d(np.interp(t,np.arange(len(P)),P[:,i]),70,mode='nearest') for i in(0,1)],1); w=np.interp(t,np.arange(len(P)),wd); d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); nx,ny=-d[:,1],d[:,0]; u=np.linspace(1,-1,W)
    q=cv2.remap(A,(c[:,:1]+nx[:,None]*w[:,None]*u).astype(np.float32),(c[:,1:]+ny[:,None]*w[:,None]*u).astype(np.float32),cv2.INTER_LANCZOS4).astype(np.float32); B,R=q[...,0],q[...,2]; mx=q.max(2); v=np.linspace(0,1,H)[:,None]; U=np.linspace(-1,1,W)[None]
    ok=((B>R+4)&(B-R<62)&(mx>105)&(q.min(2)<222)).astype(np.float32); o=None
    for sg in(40,12,3): dd=cv2.GaussianBlur(ok,(0,0),sg)[...,None]; z=cv2.GaussianBlur(q*ok[...,None],(0,0),sg)/(dd+1e-5); tt=np.clip(dd*4,0,1); o=z if o is None else o*(1-tt)+z*tt
    m=cv2.GaussianBlur(ok,(0,0),1)[...,None]; q=q*m+o*(1-m)
    f=cv2.GaussianBlur(q,(0,0),sigmaX=.6,sigmaY=26); f=f*.80+cv2.GaussianBlur(q,(0,0),sigmaX=.6,sigmaY=7)*.20 # 毛の向きにだけならす。横切る線は消え、毛すじが残る
    lo=cv2.GaussianBlur(f,(0,0),sigmaX=34,sigmaY=90); k=f-lo; k2=np.concatenate([k[:,::3],k[:,1::3][:,::-1],k[:,2::3]],1)[:,:W]; k=k*.75+k2[::-1]*.65; f=lo*.30+np.array([206,184,166.])*.70+k*(17/k.std()) # 細い毛すじは、同じ切り抜きを横に縮めて重ねる; print(n,ok.mean().round(2),k.std().round(1))
    # 毛先：細い房が長さをずらしてほどける
    rg=np.random.RandomState(70+n); al=np.zeros((H,W),np.float32); N=9
    for j in range(N):
        cs=-.86+1.72*j/(N-1)+rg.uniform(-.05,.05); L=.97-.30*abs(cs)**1.6-rg.uniform(0,.16); s0=rg.uniform(.40,.58); r0=.20+rg.uniform(0,.05); wid=r0*np.clip((L-v)/(L-s0),0,1)**.8; cc=cs*(1-.10*v)+.035*np.sin(v*5+j*1.9+n)*np.clip((v-.3)*2,0,1); al=np.maximum(al,np.clip((wid-np.abs(U-cc))*W*.5+.5,0,1)*(v<L)); e=np.abs(U-cc)/(wid+1e-3); f=np.where((np.abs(U-cc)<wid)[...,None]&(v>s0-.1)[...,None],f*(1-.17*np.clip(e,0,1)**4*np.clip((v-s0+.1)*5,0,1))[...,None],f)
    al*=np.clip((.985-np.abs(U))*40,0,1); O.append(np.dstack([f.clip(0,255),al*255]).astype(np.uint8))
T=np.hstack(O); Image.fromarray(cv2.cvtColor(T,cv2.COLOR_BGRA2RGBA)).save('/home/user/-/vasuto-tomori/src/ji/mayoi_taba.webp',quality=88,method=6,exact=True); al=T[...,3:]/255.; cv2.imwrite(sys.argv[2],(T[...,:3]*al+np.array([90,110,90])*(1-al)).astype(np.uint8))
