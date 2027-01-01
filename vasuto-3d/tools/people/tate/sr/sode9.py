# マヨイの袖：設定画の袖を、行ごとに幅をそろえて伸ばす → vasuto-tomori/src/ji/mayoi_sode.webp（横に4枚：左の前・外・後ろ、右の藍）
import cv2,numpy as np,os
from PIL import Image
S=4; TW,TH=256,512
aL=np.array([(320,594,676,500,616),(345,598,680,505,618),(420,602,702,505,632),(500,606,730,502,642),(560,612,752,498,646),(590,614,760,498,646),(650,616,764,498,646)],float)
I={v:cv2.imread(f'I9_{v}.png') for v in 'fsb'}; O=[]
def fill(p,ok,sgs=(40,12,3)):
    w=ok.astype(np.float32); o=None
    for sg in sgs: d=cv2.GaussianBlur(w,(0,0),sg)[...,None]; z=cv2.GaussianBlur(p*w[...,None],(0,0),sg)/(d+1e-5); t=np.clip(d*4,0,1); o=z if o is None else o*(1-t)+z*t
    m=cv2.erode(w,np.ones((3,3)))[...,None]; return p*m+o*(1-m)
def paper(p): return ((p.min(2)>242)&(p.max(2)-p.min(2)<9)).astype(np.uint8)
def teeth(n,base): # 袖口のほつれ
    u=np.linspace(0,1,TW)[None]; r=np.random.RandomState(n+2).rand(4)*6.28; return base-.05*np.abs(np.sin(u*9+r[0]))-.035*np.abs(np.sin(u*23+r[1]))
vv=np.linspace(0,1,TH); y=335+vv*300
for n,v in enumerate('fsb'):
    a,b=[np.interp(y,aL[:,0],aL[:,j]) for j in ((1,2) if v!='s' else (3,4))]
    if v=='b': a,b=np.interp(y,[345,500,560,600],[334,304,290,290]),np.interp(y,[345,500,600],[398,402,400])
    if v=='f': b=b-16*np.clip((y-430)/130,0,1)
    u=np.linspace(.10,.90,TW)[None]; x=a[:,None]*(1-u)+b[:,None]*u
    p=cv2.remap(I[v],(x*S).astype(np.float32),np.repeat(((y+40)*S)[:,None],TW,1).astype(np.float32),cv2.INTER_AREA if 0 else cv2.INTER_LINEAR).astype(np.float32)
    k=cv2.dilate(cv2.morphologyEx(paper(p),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)),np.ones((5,5),np.uint8)); hd=cv2.dilate(((p[...,2]-p[...,0]>22)&(p[...,2]>150)&(p[...,1]>120)).astype(np.uint8),np.ones((5,5),np.uint8)); hd[:int(TH*.78)]=0
    if v=='f': k[:, :int(TW*.0)]=1
    c=fill(p,(k==0)&(hd==0)); al=(vv[:,None]<teeth(n,.985)).astype(np.float32); O.append(np.dstack([c.clip(0,255),cv2.GaussianBlur(al,(0,0),.8)*255]).astype(np.uint8))
if not os.path.exists('o9sodeR.png'):
    from up import up
    J=cv2.imread('../uke_0101/03.jpg'); cv2.imwrite('o9sodeR.png',up(J[300:640,120:280]))
J=cv2.imread('o9sodeR.png'); q=4*864/1100.; X=lambda x:(x*864/1100.-120)*4; Y=lambda yy:(yy*864/1100.+168-300)*4
L=np.array([(300,268,318),(340,258,318),(400,222,312),(450,196,306),(500,186,300),(530,205,298),(560,222,296)],float)
yp=300+vv*262; a=np.interp(yp,L[:,0],L[:,1]); b=np.interp(yp,L[:,0],L[:,2])-26; a=a+6; u=np.linspace(.08,.94,TW)[None]; x=X(a[:,None]*(1-u)+b[:,None]*u)
p=cv2.remap(J,x.astype(np.float32),np.repeat(Y(yp)[:,None],TW,1).astype(np.float32),cv2.INTER_LINEAR).astype(np.float32)
ok=(p.max(2)<205)&(p[...,0]>p[...,2]-4); ok[int(TH*.8):]|=p[int(TH*.8):].max(2)<232; ok=cv2.erode(ok.astype(np.uint8),np.ones((5,5),np.uint8)); c=fill(p,ok>0); al=(vv[:,None]<teeth(7,.985)).astype(np.float32); O.append(np.dstack([c.clip(0,255),cv2.GaussianBlur(al,(0,0),.8)*255]).astype(np.uint8))
T=np.hstack(O); Image.fromarray(cv2.cvtColor(T,cv2.COLOR_BGRA2RGBA)).save('/home/user/-/vasuto-tomori/src/ji/mayoi_sode.webp',quality=90,method=6,exact=True); al=T[...,3:]/255.; cv2.imwrite('../ev/x9.jpg',np.hstack([(T[...,:3]*al+np.array([90,150,90])*(1-al)).astype(np.uint8),cv2.resize(J,(int(J.shape[1]*512/J.shape[0]),512))]))
