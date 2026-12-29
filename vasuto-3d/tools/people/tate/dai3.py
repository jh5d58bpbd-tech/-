# レン6・エナ7・リノ8 の三方の図を、高さ1200の台紙へ
import cv2,numpy as np
S='/tmp/claude-0/s/068880560709/scratchpad/'; I=S+'in_98534/f0%d.webp'
# 図ごとの枠 x0,x1,y0,y1, 頭の上, 足の下, まん中
G={'6':(1,dict(f=(500,737,60,800,78,792,621),b=(733,955,60,800,82,790,832),s=(935,1180,60,800,80,790,1003))),
   '7':(2,dict(f=(487,768,45,810,56,804,622),s=(765,952,45,810,58,803,850),b=(935,1185,45,810,57,803,1068))),
   '8':(3,dict(f=(712,962,28,690,44,676,825),s=(950,1130,28,690,48,676,1040),b=(1145,1370,28,690,44,676,1254)))}
def mask(im,lo):
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32); d=np.linalg.norm((lab-np.median(lab[:8].reshape(-1,3),0))*[.8,1.3,1.3],axis=2); n,l,st,_=cv2.connectedComponentsWithStats((d<lo).astype(np.uint8),connectivity=4); e=np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]); m=(~np.isin(l,[k for k in e if k])).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2))); n,l,st,_=cv2.connectedComponentsWithStats(m); k=1+st[1:,4].argmax(); return (l==k).astype(np.uint8)*255
if __name__=='__main__':
    for k,(i,V) in G.items():
        T=cv2.imread(I%i); o=[]
        for v in 'fsb':
            x0,x1,y0,y1,yt,yb,cx=V[v]; q=1200/(yb-yt); c=T[y0:y1,x0:x1]; a=mask(c,10 if k!='8' else 7); M=np.float32([[q,0,500-(cx-x0)*q],[0,q,-(yt-y0)*q]]); im=cv2.warpAffine(c,M,(1000,1200),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); al=cv2.warpAffine(a,M,(1000,1200)); cv2.imwrite(f'c{k}_{v}.png',np.dstack([im,al]))
            g=(im*(al[...,None]/255.)+np.array([90,60,90])*(1-al[...,None]/255.)).astype(np.uint8)[:,190:810]; g=cv2.resize(g,None,fx=1.25,fy=1.25)
            for t in range(200,810,50): x=int((t-190)*1.25); cv2.line(g,(x,0),(x,1500),(255,255,255) if t%100==0 else (150,150,150),1); cv2.putText(g,str(t),(x+1,9),0,.36,(0,255,255),1)
            for t in range(0,1200,50): y=int(t*1.25); cv2.line(g,(0,y),(800,y),(255,255,255) if t%100==0 else (150,150,150),1); cv2.putText(g,str(t),(0,y+10),0,.36,(0,255,255),1)
            o.append(g)
        cv2.imwrite(S+f'ev/D{k}.jpg',np.hstack(o))
