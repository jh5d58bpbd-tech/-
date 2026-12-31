# ヨイの胸：斜めの絵の手前半分から、正面向きのえりの合わせと帯を起こす → t4/mune5.png
import cv2,numpy as np
a=cv2.imread('I5_f.png'); o=a.copy(); OY=580; X,Y=np.meshgrid(np.arange(390,615,.25),np.arange(228,612,.25))
ds=(X-502)+.35*np.clip(Y-318,0,None); D=np.maximum(np.abs(ds),np.interp(Y,[228,240,290,314],[16,15,9,0])); kx=295+1.679*D-.699*(Y-318); ky=332+.268*D+1.021*(Y-318)
D2=np.abs(X-502); ox=np.minimum(292+D2,394); oy=413+.2*(ox-290)+.0019*(ox-290)**2+np.interp(Y,[392,430,484],[1,22,44]); t=Y>392; kx=np.where(t,ox,kx); ky=np.where(t,oy,ky)
t=Y>484; kx=np.where(t,316+.85*D2,kx); ky=np.where(t,352+.4*(Y-484)-.1*D2,ky) # 帯の下は、同じ着物の花柄
im=cv2.remap(a,((178+1.02*kx)*4).astype(np.float32),((-29+1.02*ky+40)*4).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
bl=im.astype(int); bl=((bl[...,0]>bl[...,2]+18)&(Y<300)).astype(np.uint8); bl=cv2.dilate(cv2.morphologyEx(bl,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)),np.ones((21,21),np.uint8)); bl=cv2.GaussianBlur(bl.astype(np.float32),(0,0),3)[...,None]; im=im*(1-bl)+np.array([34,24,28])*bl # 夜空の青は着物の地の色へ
sv=np.clip((36*(314-Y)/78-5-np.abs(X-502))/1.5+.5,0,1)*np.clip((312-Y)/3,0,1); sc=np.median(a[int((-29+1.02*258+40)*4):int((-29+1.02*268+40)*4),int((178+1.02*375)*4):int((178+1.02*395)*4)].reshape(-1,3),0); sh=np.clip(1-.16*np.exp(-((36*(314-Y)/78-5-np.abs(X-502))/5)**2),0,1); im=im*(1-sv[...,None])+(sc*sh[...,None])*sv[...,None] # えりの内がわは肌
e=(np.exp(-((Y-392)/1.6)**2)+np.exp(-((Y-484)/2)**2))[...,None]*.7; im=(im*(1-e)+np.array([24,16,18])*e).astype(np.uint8)
o=np.full((2400,2000,3),255,np.uint8); w=cv2.resize(np.minimum(im,245),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); o[456:456+w.shape[0],780:780+w.shape[1]]=w; cv2.imwrite('../t4/mune5.png',o); cv2.imwrite('../ev/mu.jpg',cv2.resize(im,None,fx=.6,fy=.6))
