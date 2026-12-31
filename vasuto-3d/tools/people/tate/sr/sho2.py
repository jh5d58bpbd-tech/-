# オボロ：斜め向きの設定画から、正面の髪と顔を起こす。顔は手前の半分を左右に写す（描き足さない）: python sho2.py
import sys; sys.argv=['x','2']
import cv2,numpy as np,kiri
a,_=kiri.load('f'); cv2.imwrite('I2_f.png',a); H,W=a.shape[:2]; pap=np.median(a[200:320,1300:1500].reshape(-1,3),0)
r=cv2.warpAffine(a,cv2.getRotationMatrix2D((2000,560),-9,1),(W,H),flags=cv2.INTER_CUBIC,borderValue=pap.tolist())
y=np.arange(H)/4-40; x=np.arange(W)/4.; mid=np.interp(y,[-40,20,40,60,100,130,145,164,200],[492,480,472,468,463,465,474,481,481]); mid=cv2.GaussianBlur(mid.reshape(-1,1).astype(np.float32),(1,121),0)[:,0]
hx=np.zeros((H,W),np.float32); fx=hx.copy(); yy=np.repeat(np.arange(H,dtype=np.float32)[:,None],W,1)
for i in range(H):
    s=mid[i]; hx[i]=np.interp(x,[0,438,502,547,566,1000],[-8+0,430,s,535,575,1009]); d=np.abs(x-502); k=np.interp(y[i],[134,142],[8,12]); fx[i]=s+np.interp(d,[0,k,34.6,46,60,300],[0,16,44,71,90,330])
hx=cv2.GaussianBlur(hx,(41,1),0); h=cv2.remap(r,hx*4,yy,cv2.INTER_CUBIC,borderValue=pap.tolist()); f=cv2.remap(r,fx*4,yy,cv2.INTER_CUBIC,borderValue=pap.tolist())
X,Y=np.meshgrid(x,y); w=np.clip((X-452)/8,0,1)*np.clip((Y-46)/12,0,1); w=np.where(X>502,1,w)[...,None]; h=(h*(1-w)+f*w).clip(0,255).astype(np.uint8) # 左の外がわは絵のとおりの乱れ毛
M=lambda z:(z[:kiri.YY(259)].max(2)<112)
for n,z in(('h',h),('f',f)): cv2.imwrite(f'S2_{n}.png',z); np.save(f'S2_{n}.npy',M(z))
def g(z): 
    p=z[80:920,1560:2500].copy()
    for j in range(390,625,10): cv2.line(p,((j-390)*4,0),((j-390)*4,840),(0,150,0) if j%50 else (0,0,255),1)
    for j in range(-20,190,10): cv2.line(p,(0,(j+20)*4),(940,(j+20)*4),(0,150,0) if j%50 else (0,0,255),1)
    return p
cv2.imwrite('../ev/s2.jpg',np.hstack([g(h),g(f)]))
for v in 'sb':
    q,_=kiri.load(v); cv2.imwrite(f'I2_{v}.png',q); m=q[:kiri.YY(259)].max(2)<112; np.save(f'm2_{v}.npy',m)
