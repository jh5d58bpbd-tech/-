# 靴：設定画の横・前・後ろの絵から寸法を取り、輪を重ねて形を起こす。単位は設定画の画素、y は下向き
import numpy as np,cv2; from scipy.interpolate import PchipInterpolator as PI; from scipy.ndimage import map_coordinates
U=1.72/2400; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'; C={'R':(-8,-20,-15),'L':(318,-70,7)}  # 足首の位置と、つま先の向き
T=lambda a:PI(np.array(a)[:,0],np.array(a)[:,1:])
#  絵の高さ  後ろ  前  半幅   とがり   （横の絵の枠：0.85倍）
R_=T([(84,204,306,50,2.2),(90,197,313,57,2.3),(100,196,314,58,2.3),(146,198,314,57,2.3),(152,202,310,53,2.2),(158,202,311,53,2.2),(185,196,316,54,2.2),(208,190,324,56,2.2),(232,184,338,58,2.3),(250,181,362,60,2.35),(268,179,390,63,2.4),(286,177,416,66,2.5),(302,176,440,68,2.6),(318,175,460,70,2.7),(332,174,472,71,2.8),(342,172,478,72,2.8),(345,160,488,79,2.9),(352,157,492,81,2.9),(372,158,492,81,2.9),(378,162,489,79,2.9),(392,166,478,77,2.9),(402,170,462,74,2.8),(405,178,440,68,2.8)])
HS=np.r_[84,87,90,100,115,130,146,149,152,155,158,170,185,196,208,220,232,241,250,259,268,277,286,294,302,310,318,325,332,338,342,343.5,345,348,352,362,372,375,378,385,392,398,402,405]; N=36; ZC=255; k=.85
def ring(h):
    b,f,w,p=R_(h); p=2.2+(p-2.2)*.35; th=np.arange(N)/N*2*np.pi; c,s=np.cos(th),np.sin(th); z=(b+f)/2+(f-b)/2*np.sign(c)*abs(c)**(2/p); x=np.sign(s)*abs(s)**(2/p)
    t=(z-b)/(f-b); long=np.clip((f-b-140)/160,0,1); w_=w*(1-long*(.20-.20*np.clip((t-.12)/.5,0,1)+.16*np.clip((t-.62)/.38,0,1)**1.6)); low=np.clip((h-343)/6,0,1); w_=w_*(1-low*.09*np.exp(-((t-.42)/.13)**2)); return x*w_/k,z   # 土踏まず
def katachi(side):
    V=[];ins=[(.86,86),(.80,100),(.76,128)]  # はき口は内へ折り返す
    for q,h in ins[::-1]: x,z=ring(90); V.append(np.c_[x*q,np.full(N,h),(z-ZC)*q+ZC])
    for h in HS: x,z=ring(h); arch=np.clip((h-374)/20,0,1)*11*np.exp(-((z-300)/42)**2)+np.clip((h-350)/40,0,1)*16*np.clip((z-430)/60,0,1)**2; V.append(np.c_[x,h-arch,z])
    x,z=ring(405); V.append(np.c_[x*.6,np.full(N,402.),(z-309)*.7+309]); V=np.array(V); M=len(V); q=np.arange(M*N).reshape(M,N); j=np.roll(q,-1,1); f=np.concatenate([np.stack([q[:-1],q[1:],j[1:]],-1).reshape(-1,3),np.stack([q[:-1],j[1:],j[:-1]],-1).reshape(-1,3)])
    v=np.vstack([V.reshape(-1,3),[[0,402,309]]]); l=q[-1]; f=np.vstack([f,np.stack([l,np.full(N,M*N),np.roll(l,-1)],1)]); return to_world(v,side),f
def ax(side): cx,cz,a=C[side]; a=np.radians(a); return cx,cz,np.array([np.cos(a),-np.sin(a)]),np.array([np.sin(a),np.cos(a)])   # 横の向き、前の向き（x,z）
def to_world(v,side): cx,cz,X,Z=ax(side); zl=(v[:,2]-ZC)/k; g=v[:,0][:,None]*X+zl[:,None]*Z; return np.c_[(cx+g[:,0])*U,1.72-(1900+v[:,1]/k)*U,(cz+g[:,1])*U]
def to_local(p,side): cx,cz,X,Z=ax(side); g=np.c_[p[:,0]/U-cx,p[:,2]/U-cz]; return np.c_[g@X,((1.72-p[:,1])/U-1900)*k,(g@Z)*k+ZC]
def iro(p,n,side):
    q=to_local(p,side); _,_,X,Z=ax(side); nl=np.c_[n[:,0]*X[0]+n[:,2]*X[1],-n[:,1],n[:,0]*Z[0]+n[:,2]*Z[1]]; h=q[:,1].clip(86,404); out=1 if side=='L' else -1
    im=[cv2.imread(S+f'n9/R00_{v}.png')[...,::-1].astype(np.float32)/255 for v in(0,1,2)]; at=lambda m,x,y: np.stack([map_coordinates(m[...,c],[1900+y/k,x],order=1,mode='nearest') for c in range(3)],1)
    B=R_(np.clip(h,86,404)); b,f=B[:,0]+7,B[:,1]-8-16*np.clip((h-215)/20,0,1)*np.clip((350-h)/15,0,1); z=np.clip(q[:,2],b,f); zz=np.where(z>465,465+(z-465)*.6,z); c1=at(im[1],944+zz/k-306,h)            # 横
    cx=np.interp(h,[84,150,230,270,300,340,404],[232,234,246,236,216,190,186]); hw=np.interp(h,[84,150,230,270,300,340,404],[40,38,42,44,50,58,58]); t=np.clip(q[:,0]/(B[:,2]/k),-.95,.95)*out*-1; c0=at(im[0],694+(cx+t*hw)/k,h)   # 前（右足の絵。左足は鏡）
    cb=np.interp(h,[84,200,340,404],[310,308,304,306]); hb=np.interp(h,[84,200,340,404],[48,47,50,56]); c2=at(im[2],524+(cb+np.clip(q[:,0]/(B[:,2]/k),-.95,.95)*hb*out)/k,h)
    wf=np.clip((np.hypot(np.clip(nl[:,2],0,1),np.clip(-nl[:,1],0,1))-.62)/.22,0,1)*np.clip((338-h)/18,0,1); wb=np.clip((-nl[:,2]-.55)/.25,0,1); c=c1*(1-wf-wb)[:,None]+c0*wf[:,None]+c2*wb[:,None]
    bot=np.clip((q[:,1]-396)/6,0,1)*np.clip(nl[:,1],0,1); c=c*(1-bot[:,None])+np.array([.07,.09,.13])*bot[:,None]; inn=np.clip((.93-np.abs(np.hypot(q[:,0]/57*k,(q[:,2]-255)/58)))/.05,0,1)*(q[:,1]<135)*np.clip(1-(q[:,1]-84)/30,0,1)*0; return c
