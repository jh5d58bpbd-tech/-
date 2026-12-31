# ヨイの布：設定画の袖と胸の花柄を散らして、裾・袖の後ろ（sk5.png）と背中（se5.png）を作る。えりの帯も絵から: python nuno5.py
import cv2,numpy as np
a=cv2.imread('I5_f.png').astype(np.float32); old=cv2.imread('../t4/sk5_mae.png').astype(np.float32); rg=np.random.default_rng(5)
P=lambda x,y:((178+1.02*x)*4,(-29+1.02*y+40)*4)
src=[(425,335,488,402),(432,372,492,408),(445,470,515,545),(372,322,432,372),(330,350,392,402),(455,480,515,560),(430,340,480,400)]
def nuno(H,W,n):
    o=np.zeros((H,W,3),np.float32)+np.array([34,22,26.]); o+=cv2.GaussianBlur(rg.normal(size=(H,W)).astype(np.float32),(0,0),40)[...,None]*120
    for r in range(n):
        x0,y0,x1,y1=src[rg.integers(len(src))]; (u0,v0),(u1,v1)=P(x0,y0),P(x1,y1); c=a[int(v0):int(v1),int(u0):int(u1)]; s=.40*rg.uniform(.8,1.2); an=rg.uniform(-60,60); h,w=c.shape[:2]; c=c[:,::-1] if rg.random()<.5 else c
        M=cv2.getRotationMatrix2D((w/2,h/2),an,s); X=rg.uniform(0,W); Y=rg.uniform(0,H); M[:,2]+=[X-w/2,Y-h/2]; yy,xx=np.mgrid[0:h,0:w]; m=np.clip(2.6*(1-np.hypot((xx-w/2)/(w/2),(yy-h/2)/(h/2))),0,1).astype(np.float32)
        for dx in(0,-W if X>W/2 else W): # 横はひと回りつながる
            M2=M.copy(); M2[0,2]+=dx; q=cv2.warpAffine(c.copy(),M2,(W,H),flags=cv2.INTER_AREA); k=cv2.warpAffine(m,M2,(W,H))[...,None]; o=o*(1-k)+q*k
    return o.clip(0,255)
f=nuno(1290,1600,330); y=np.arange(1290)[:,None]; x=np.arange(1600)[None]
sh=1-.10*(1+np.sin(x/1600*2*np.pi*17+np.sin(y/300.)))/2; f=f*sh[...,None]; r=np.clip((y-500)/800,0,1)[...,None]; f=f*(1-r*.35)+f.max(2,keepdims=True)*np.array([.30,.16,.72])*r*.35+np.array([8,4,26.])*r*.6 # 裾へ向けて少し赤く（設定画の裾と同じ）
L=846+(905-846)*y/1240.; Rr=1036+(1092-1036)*y/1240.; k=np.clip(np.minimum(x-L,Rr-x)/2+.5,0,1); k=np.maximum(k,np.clip((y-1234)/2,0,1)); k=cv2.GaussianBlur(k.astype(np.float32),(0,0),1)[...,None]; o=f*(1-k)+old*k
t=old[60:350,585:735]; tm=cv2.GaussianBlur((t[...,2]>t[...,0]+38).astype(np.float32),(0,0),2)[...,None]; tm=np.clip(tm*1.6,0,1); o[60:350,585:735]=o[60:350,585:735]*(1-tm)+t*tm
cv2.imwrite('../t4/sk5.png',o.clip(0,255).astype(np.uint8))
# 背中
b=nuno(2400,2000,0) if 0 else np.full((2400,2000,3),255,np.float32); n=nuno(800,480,80); b[440:1240,760:1240]=n
xs=(np.arange(760,1240)/2.-500); d=np.abs(xs); px=np.interp(d,[0,40,100],[405,440,482]); pc=np.interp(px,[360,400,440,482],[318,298,291,299]); yt=236+18*(d/95)**2
for i in range(len(xs)):
    Y=np.arange(440,640)/2.; of=(Y-yt[i])*1.0-24; u,v=P(np.full(len(Y),px[i]),pc[i]+of); c=cv2.remap(a,u.astype(np.float32)[:,None],v.astype(np.float32)[:,None],1)[:,0]; w=((of<17)).astype(np.float32)[:,None]; c=np.where((of<-17)[:,None],np.array([34,24,28.]),c); b[440:640,760+i]=b[440:640,760+i]*(1-w)+c*w
cv2.imwrite('../t4/se5.png',np.minimum(b,np.where(b==255,255,245)).astype(np.uint8)); cv2.imwrite('../ev/w3.jpg',np.hstack([cv2.resize(o.clip(0,255).astype(np.uint8),(1000,806)),cv2.resize(b[440:1240,760:1240].astype(np.uint8),(484,806))]))
