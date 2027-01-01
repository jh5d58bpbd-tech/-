# 髪の切り抜きを、頭の丸みに沿わせた四枚の面にする。輪郭のほつれ毛まで、絵のとおりに出る
import numpy as np,cv2
from ko import raster,vnorm
def yama(d,s): # となりより急に落ちこまないように、山のすそを広げる
    for _ in range(90):
        e=d.copy()
        for dy,dx,l in((0,1,1),(1,0,1),(1,1,1.414),(1,-1,1.414)):
            for a,b in((dy,dx),(-dy,-dx)): e=np.maximum(e,np.roll(d,(a,b),(0,1))-s*l)
        if np.abs(e-d).max()<1e-3: break
        d=e
    return d
def men(tile,Pm,Fm,cx,cz,eye,x0,step=5.,uki=2.6,S=300,YT=-40,kata=1.35,suna=0,yoko=(484,86,448),oku=None,cz0=500.): # Pm は設定画の単位(x,y,s:奥行。前が小さい)
    A=cv2.imread(tile,-1)[...,3]; V=[];F=[];T=[];W=[];OS=[];NS=[];o=0
    R3=A.shape[0]>2048; C=.70710678 # 三段目があれば、ななめ前の二枚（p 左前、q 右前）
    for j,v in enumerate(('f','s','b','r')+(('p','q') if R3 else ())):
        al=A[(j//2)*1024:(j//2)*1024+1024,(j%2)*1024:(j%2)*1024+1024]; vv='s' if v=='r' else v; X0=x0[vv] if vv in x0 else cx*C+(1 if v=='p' else -1)*cz0*C-S/2
        q,d={'f':(Pm[:,0],-Pm[:,2]),'b':(1000-Pm[:,0],Pm[:,2]),'s':(Pm[:,2],Pm[:,0]),'r':(Pm[:,2],-Pm[:,0]),'p':((Pm[:,0]+Pm[:,2])*C,(Pm[:,0]-Pm[:,2])*C),'q':((Pm[:,0]-Pm[:,2])*C,(-Pm[:,0]-Pm[:,2])*C)}[v]; d0=d.min(); n=int(S/2)
        fb,bc,_=raster(np.stack([(q-X0)/2,(Pm[:,1]-YT)/2],1),d,Fm,n,n); D=np.where(fb>=0,(d[Fm[np.maximum(fb,0)]]*bc).sum(2),-1e4); raw=D.copy(); D=yama(D,kata*2); D=cv2.GaussianBlur(D.astype(np.float32),(0,0),2.2)+uki*(1. if vv!='s' else .8)
        N=int(S/step)+1; g=np.arange(N)*step; gx,gy=np.meshgrid(g,g); dd=cv2.remap(D,(gx/2).astype(np.float32),(gy/2).astype(np.float32),1,borderMode=cv2.BORDER_REPLICATE)
        px=1024/S; use=np.zeros((N-1,N-1),bool); at=cv2.dilate(al,np.ones((3,3)))
        for a in range(N-1):
            for b in range(N-1): use[a,b]=at[int(a*step*px):int((a+1)*step*px)+1,int(b*step*px):int((b+1)*step*px)+1].max()>60
        id_=np.full((N,N),-1); ys,xs=np.where(use); 
        for a,b in((0,0),(1,0),(0,1),(1,1)): id_[ys+a,xs+b]=0
        SO=cv2.distanceTransform((raw<-9e3).astype(np.uint8),cv2.DIST_L2,5)*2; so=cv2.remap(SO,(gx/2).astype(np.float32),(gy/2).astype(np.float32),1,borderMode=cv2.BORDER_REPLICATE); yy,xx=np.where(id_==0); OS.append(np.clip((so[yy,xx]-6)/10,0,1)); NS.append(np.tile({'f':(0,0,1.),'b':(0,0,-1.),'s':(1.,0,0),'r':(-1.,0,0),'p':(C,0,C),'q':(-C,0,C)}[v],(len(yy),1))); id_[yy,xx]=np.arange(len(yy)); Q=gx[yy,xx]+X0; Yv=gy[yy,xx]+YT; dz=dd[yy,xx]
        if oku and v=='f': t_=np.clip((oku[0]-Yv)/oku[1],0,1); t_=t_*t_*(3-2*t_); dz=dz*(1-t_)-oku[2]*t_; OS[-1]=np.maximum(OS[-1],np.clip(t_*4,0,1)) # 結い髪は、頭の後ろの深さへ
        p={'f':lambda:(Q,Yv,-dz),'b':lambda:(1000-Q,Yv,dz),'s':lambda:(dz,Yv,Q),'r':lambda:(-dz,Yv,Q),'p':lambda:((Q+dz)*C,Yv,(Q-dz)*C),'q':lambda:((Q-dz)*C,Yv,(-Q-dz)*C)}[v](); V.append(np.stack(p,1))
        f=np.concatenate([np.stack([id_[ys,xs],id_[ys+1,xs],id_[ys,xs+1]],1),np.stack([id_[ys,xs+1],id_[ys+1,xs],id_[ys+1,xs+1]],1)]); F.append(f+o); o+=len(yy)
        RY=1/3 if R3 else .5; T.append(np.stack([(j%2)*.5+gx[yy,xx]/S*.5,(j//2)*RY+gy[yy,xx]/S*RY],1)); W.append(np.where(Q<yoko[2]+(yoko[0]-yoko[2])*np.clip((Yv-yoko[1]+20)/60,0,1),9,j) if vv=='s' else np.full(len(yy),j))
    V,F,T,W=np.vstack(V),np.vstack(F),np.vstack(T),np.concatenate(W); n=np.stack([(V[:,0]-cx),-(V[:,1]-eye)*.55,-(V[:,2]-cz)],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; O_=np.concatenate(OS)[:,None]*suna; n=n*(1-O_)+np.vstack(NS)*O_; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9 # 輪郭の外へ出た飾りは、面のまっすぐな向き
    return V,F,T,n,W
