# 袖と鞄：設定画の横・前・後ろの絵を、向きで分けて写す（ふちの光は拾わない）
import numpy as np,cv2; from scipy.ndimage import map_coordinates,gaussian_filter1d; U=1.72/2400; S=__import__('os').environ['YUKI_WORK'].rstrip('/')+'/'
im=[cv2.imread(S+f'n9/R00_{v}.png')[...,::-1].astype(np.float32)/255 for v in range(4)]; at=lambda m,X,Y: np.stack([map_coordinates(m[...,c],[Y,X],order=1,mode='nearest') for c in range(3)],1)
def px(p): return p[:,0]/U,(1.72-p[:,1])/U,p[:,2]/U
def ext(v,k): # 高さごとの幅
    P=np.c_[px(v)]; Y=np.arange(P[:,1].min(),P[:,1].max(),8.); lo=[];hi=[]
    for y in Y: a=P[abs(P[:,1]-y)<14,k]; lo.append(a.min()); hi.append(a.max())
    lo,hi=[gaussian_filter1d(np.array(a),1.5,mode='nearest') for a in(lo,hi)]; return lambda y:(np.interp(y,Y,lo),np.interp(y,Y,hi))
def sode(p,n,side,VL,VR,old):
    x,y,z=px(p); own=VL if side=='L' else VR; X=ext(own,0)(y); XL=ext(VL,0)(y); Z=ext(own,2)(y); t=2*(x-X[0])/(X[1]-X[0]+1e-6)-1; t=np.clip(t if side=='L' else -t,-1,1)*.62; u=np.clip(2*(z-Z[0])/(Z[1]-Z[0]+1e-6)-1,-.70,.82)
    xl=(XL[0]+XL[1])/2+(XL[1]-XL[0])/2*t; zz=(Z[0]+Z[1])/2+(Z[1]-Z[0])/2*u; c1=at(im[1],944+zz,y) if side=='R' else at(im[3],701-zz,y); c0=at(im[0],1000+xl,y); Y_=np.arange(400,1200,4.); lo_,hi_=ext(VL,0)(Y_); m=int(1030-(lo_+hi_).mean()/2); yq=[430,530,630,730,830,930,1030,1130]; bo=np.interp(y,yq,[603,553,537,518,492,475,492,490]); bi=np.interp(y,yq,[640,648,655,650,645,640,605,600]); tb=np.clip(t/.62,-1,1)*.72; c2=at(im[2],(m-190-380-200)+(bo+bi)/2+(bo-bi)/2*tb,y)
    o=1 if side=='L' else -1; ins=np.clip((-n[:,0]*o-.1)/.5,0,1); wf=np.clip((n[:,2]-.55)/.3,0,1)*np.clip((y-520)/60,0,1); wb=np.clip((-n[:,2]-.45)/.3,0,1)*np.clip((y-520)/60,0,1); c1=c1*(1-.3*ins)[:,None]; c=c1*(1-wf-wb)[:,None]+c0*wf[:,None]+c2*wb[:,None]; top=np.clip((n[:,1]-.45)/.3,0,1)[:,None]; return c*(1-top)+old*top
def kaban(p,n,V,old):
    x,y,z=px(p); Z=ext(V,2)(y); zz=np.clip(z,Z[0]+16,Z[1]-8); c=np.where((x>0)[:,None],at(im[3],701-zz,y),at(im[1],944+zz,y)); w=np.clip((np.abs(n[:,0])-.55)/.2,0,1)[:,None]; return old*(1-w)+c*w
def waki(p,n,V,old): # 腕に隠れたわき：前の絵の、ふちより内がわの色をのばす
    x,y,z=px(p); X=ext(V,0)(y); c=np.stack([np.interp(y,[440,800,1000,1150],k) for k in([.20,.15,.13,.22],[.25,.25,.31,.34],[.39,.39,.43,.48])],1); w=np.clip((np.abs(n[:,0])-.66)/.24,0,1)[:,None]*np.clip((y-440)/60,0,1)[:,None]; t=np.abs(2*(x-X[0])/(X[1]-X[0])-1); w=np.maximum(w,(np.clip((t-.5)/.12,0,1)*np.clip((-n[:,2]-.1)/.3,0,1)*np.clip((y-440)/60,0,1)*np.clip((1010-y)/50,0,1))[:,None]); return old*(1-w)+c*w
