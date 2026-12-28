# 設定画から、前・後ろ・横を同じものさしの台紙へ。高さ1200=1.72m、まん中 x=500
import cv2,numpy as np,sys
S='/tmp/claude-0/s/068880560709/scratchpad/'
# T画像(2倍)の座標: (x0,x1, 頭の上y, 足の下y, まん中x)。横は左向き＝人物の左側
G={'1':(1,dict(f=(0,425,18,1345,205),b=(428,858,18,1325,640),s=(845,1195,38,1322,975))),
   '4':(4,dict(f=(0,440,14,1180,265),b=(890,1410,14,1178,1105),s=(545,890,14,1172,665)))}
G['3']=(3,dict(b=(0,470,10,1465,215),s=(490,960,14,1460,665)))
G['2']=(2,dict(s=(0,420,18,1098,150),b=(424,890,26,1094,650)))
G['3f']=(0,dict(f=(0,0,0,0,0))); G['2f']=(0,dict(f=(0,0,0,0,0)))
def bg(im):
    # 紙の色から遠い所。外から続く紙だけを抜く
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype(np.float32); p=np.median(np.r_[lab[:12].reshape(-1,3),lab[:, :6].reshape(-1,3)],0); d=np.linalg.norm((lab-p)*[.8,1.3,1.3],axis=2); paper=(cv2.GaussianBlur(d,(0,0),1.2)<11).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(paper,connectivity=4); e=np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]); out=np.isin(l,[i for i in range(1,n) if i in e or st[i,4]>260]); m=(~out).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(m); k=1+st[1:,4].argmax(); return np.isin(l,[i for i in range(1,n) if i==k or st[i,4]>900])
if __name__=='__main__':
    if sys.argv[1]=='front':
        for k,f,(x0,y0,x1,y1),q,yt,cx in(('3','f03',(0,30,470,850),1.5,5,250),('2','f02',(0,0,560,790),1.59,15,255)):
            T=cv2.imread(f'{S}zip_3ff/{f}.webp')[y0:y1,x0:x1]; m=bg(T)*255; M=np.float32([[q,0,500-cx*q],[0,q,-yt*q]]); im=cv2.warpAffine(T,M,(1000,1200),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); al=cv2.warpAffine(m.astype(np.uint8),M,(1000,1200)); cv2.imwrite(f'c{k}_f.png',np.dstack([im,al]))
        K=cv2.imread(S+'ev/K.jpg'); M=np.float32([[1.02,0,500-313*1.02],[0,1.02,-28*1.02]]); f=cv2.warpAffine(K[:,:702],M,(1000,1200),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); b=np.zeros((1200,1000,3),np.uint8); b[:820,130:130+K.shape[1]-702]=K[:,702:]; o=np.full((1200,1000,1),255,np.uint8); cv2.imwrite('c5_f.png',np.dstack([f,o])); cv2.imwrite('c5_b.png',np.dstack([b,o])); cv2.imwrite('c5_s.png',np.dstack([f,o]))
        sys.exit()
    for k in sys.argv[1:]:
        i,V=G[k]; T=cv2.imread(f'{S}ev/T{i}.png'); o=[]
        for v,(x0,x1,y0,y1,cx) in V.items():
            q=1200/(y1-y0); M=np.float32([[q,0,500-cx*q],[0,q,-y0*q]]); c=T.copy(); m=bg(T[:,x0:x1]); a=np.zeros(T.shape[:2],np.uint8); a[:,x0:x1]=m*255
            im=cv2.warpAffine(c,M,(1000,1200),flags=cv2.INTER_CUBIC,borderValue=(235,240,245)); al=cv2.warpAffine(a,M,(1000,1200)); cv2.imwrite(f'c{k}_{v}.png',np.dstack([im,al]))
            g=(im*(al[...,None]/255.)+np.array([90,60,90])*(1-al[...,None]/255.)).astype(np.uint8)[:,180:820]; g=cv2.resize(g,None,fx=1.25,fy=1.25)
            for t in range(200,820,50): x=int((t-180)*1.25); cv2.line(g,(x,0),(x,1500),(255,255,255) if t%100==0 else (150,150,150),1); cv2.putText(g,str(t),(x+1,9),0,.33,(0,255,255),1)
            for t in range(0,1200,50): y=int(t*1.25); cv2.line(g,(0,y),(800,y),(255,255,255) if t%100==0 else (150,150,150),1); cv2.putText(g,str(t),(0,y+10),0,.33,(0,255,255),1)
            o.append(g)
        cv2.imwrite(S+f'ev/D{k}.jpg',np.hstack(o))
