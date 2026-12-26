# 右を向いた横向きの絵を、背の高さ1000でそろえて切り抜く
import sys,cv2,numpy as np,glob,onnxruntime as ort
sys.path.insert(0,'v2'); S='/tmp/claude-0/s/068880560709/scratchpad/'
src=open(S+'v2/matte.py').read().split('R=json')[0]; exec(src)
def big(a):
    n,l,st,_=cv2.connectedComponentsWithStats((a>.25).astype(np.uint8)); k=1+np.argmax(st[1:,4]); m=cv2.dilate((l==k).astype(np.uint8),np.ones((5,5))); return a*m
# 人物: (y0,y1,x0,x1)
X={'01':(125,740,715,958),'02':(60,720,715,958),'03':(66,672,935,1100),'04':(88,840,290,590),'05':(88,840,290,600),'06':(70,790,285,560),'07':(150,640,225,625),'08':(95,740,235,470)}
def out(k,im,a):
    a=np.clip((a-.08)/.84,0,1); a=big(a); ys,xs=np.where(a>.3); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; p=3; y0,x0=max(0,y0-p),max(0,x0-p); y1,x1=y1+p,x1+p; im,a=im[y0:y1,x0:x1],a[y0:y1,x0:x1]; s=1000/im.shape[0]; sz=(int(im.shape[1]*s),1000)
    # ふちの背景色を抜く：外側へ内側の色をのばす
    m=(a<.9).astype(np.uint8); f=im.astype(np.float32); w=(a>=.9).astype(np.float32)
    acc=f*w[...,None]; ww=w.copy(); fill=f.copy(); done=w>0
    for sg in(1.2,2.5,6,14): b=cv2.GaussianBlur(acc,(0,0),sg); c=cv2.GaussianBlur(ww,(0,0),sg); u=(~done)&(c>.02); fill[u]=(b/np.maximum(c,1e-4)[...,None])[u]; done|=u
    mix=np.clip((a-.5)/.4,0,1)[...,None]; f=f*mix+fill*(1-mix)
    f=cv2.resize(f,sz,interpolation=cv2.INTER_CUBIC); a=np.clip(cv2.resize(a.astype(np.float32),sz,interpolation=cv2.INTER_CUBIC),0,1); a=np.clip((cv2.GaussianBlur(a,(0,0),1.0)-.28)/.5,0,1)
    f=f+(f-cv2.GaussianBlur(f,(0,0),2.2))*.7; cv2.imwrite(S+f'cut2/f{k}.png',np.dstack([np.clip(f,0,255),a*255]).astype(np.uint8))
import os
for k,(y0,y1,x0,x1) in ({} if 'q' in sys.argv else X).items():
    im=cv2.imread(glob.glob(S+f'in9b/*/characters/{k}*.jpg')[0])[y0:y1,x0:x1]; out(k,im,isn(im))
from scipy.ndimage import binary_fill_holes
g=cv2.imread(glob.glob(S+'tripo-yuki/yuki-2*.png')[0]); a=isn(g); a=np.maximum(a,cv2.GaussianBlur(binary_fill_holes(a>.6).astype(np.float32),(0,0),1.2)*(a>.02)); a=np.maximum(a,binary_fill_holes(a>.5).astype(np.float32)*(cv2.erode((a>.5).astype(np.uint8),np.ones((3,3)))>0)); h=binary_fill_holes(cv2.morphologyEx((a>.5).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((25,25)))); h[260:]=0; a=np.where(cv2.erode(h.astype(np.uint8),np.ones((13,13)))>0,1,a); d=np.abs(g.astype(np.float32)-236).max(2); lo=np.arange(g.shape[0])[:,None]>230; a=np.where(lo&(d<7),0,a); out('00',g,a.astype(np.float32))
dg=cv2.flip(cv2.imread(glob.glob(S+'in9b/*/characters/00*.jpg')[0])[580:756,985:1172],1); out("dog",dg,isn(dg))
T=[]
for k in('00','01','02','03','04','05','06','08','07','dog'):
    q=cv2.imread(S+f'cut2/f{k}.png',-1).astype(np.float32); a=q[...,3:]/255; v=q[...,:3]*a+np.array([110,150,90])*(1-a); v=v.astype(np.uint8).copy(); print(k,q.shape)
    for i in range(0,1000,100): cv2.line(v,(0,i),(v.shape[1],i),(255,255,255),1); cv2.putText(v,str(i),(2,i+16),0,.5,(0,255,255),1)
    for i in range(0,v.shape[1],100): cv2.line(v,(i,0),(i,1000),(255,255,255),1); cv2.putText(v,str(i),(i+2,995),0,.5,(0,255,255),1)
    T.append(v)
cv2.imwrite(S+'v2/g1.jpg',np.hstack(T[:4])); cv2.imwrite(S+'v2/g2.jpg',np.hstack(T[4:8])); cv2.imwrite(S+'v2/g3.jpg',np.hstack(T[8:]))
