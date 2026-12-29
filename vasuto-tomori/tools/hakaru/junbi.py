# 設定画を、立体の画面へ写す（立体のほうを動かして合わせるため）
import hakaru as H,cv2,numpy as np,json
from multiprocessing import Pool
def one(id):
    o=[]
    for v in (0,1,2):
        ri,ra=H.ref(id,v); best=None
        for u in ((v,) if v!=1 else (1,3)):
            m=cv2.imread(H.S+f'hakaru/out/{id}_{u}.png',-1); a=m[...,3]>100; ys=np.where(a.sum(1)>2)[0]; h=ys[-1]-ys[0]+1; xs=np.where(a.any(0))[0]; cx=(xs[0]+xs[-1])/2; r4=cv2.resize(ra.astype(np.uint8),(250,300),interpolation=cv2.INTER_AREA)>0
            for q in np.arange(.94,1.061,.02):
                for dx in range(-90,91,10):
                    for dy in (-24,-12,0,12,24):
                        s=1200*q/h/4; M=np.float32([[s,0,125+dx/4-cx*s],[0,s,300-ys[-1]*s+dy/4]]); w=cv2.warpAffine(a.astype(np.uint8),M,(250,300))>0; i=(w&r4).sum()/(w|r4).sum()
                        if best is None or i>best[0]: best=(i,M*4,u)
        I=cv2.invertAffineTransform(best[1]); im=cv2.warpAffine(np.dstack([cv2.cvtColor(ri,cv2.COLOR_BGR2RGB)*ra[...,None],ra.astype(np.uint8)*255]),I,(1000,1200),flags=cv2.INTER_AREA); im=cv2.resize(im,(125,150),interpolation=cv2.INTER_AREA); im[...,:3]=np.where(im[...,3:]>0,np.minimum(255,im[...,:3]*(255./np.maximum(im[...,3:],1))),0); o.append(dict(u=best[2],px=im.reshape(-1).tolist()))
    return id,o
if __name__=='__main__':
    with Pool(3) as p: json.dump(dict(p.imap(one,[k for k in H.N if k!='cat'])),open(H.S+'hakaru/ref.json','w'))
