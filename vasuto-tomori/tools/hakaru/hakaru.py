# 設定画と立体を、同じ角度で重ねて測る: python hakaru.py [id…] → hakaru/z_id.jpg と hakaru/kekka.json
import cv2,numpy as np,json,sys,os
import os
S=os.environ['OKIBA']+'/'; H=os.path.abspath(os.path.dirname(__file__)+'/../../..')+'/'
N=dict(yuki='h0',aya='h1',neo='h2',matsu='h3',machi='h4',hoshi='h5',oto='h6',cat='h7',cosmos='h8',ame='c1',tsuki='c2',mori='c3',nami='c4',ren='c6',ena='c7',rino='c8',mayoi='c9')
JP=dict(yuki='ユキ',aya='サクラ',neo='ミライ',matsu='ウキヨ',machi='マチオ',hoshi='ソラ',oto='オト',cat='ネコ',cosmos='アカリ',ame='シグレ',tsuki='オボロ',mori='コノハ',nami='ナギ',ren='レン',ena='エナ',rino='リノ',mayoi='マヨイ')
OB=[('頭',0,.16),('胸',.16,.36),('腰',.36,.55),('すそ',.55,.8),('足',.8,1)]
lab=lambda i: cv2.cvtColor(i.astype(np.float32)/255,cv2.COLOR_BGR2LAB)
def big(a): # いちばん大きなかたまりだけ
    a=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(a); return l==1+st[1:,4].argmax()
def ref(id,v):
    k=N[id]
    if k[0]=='h':
        import mihon; m=cv2.imread(S+f'hull/00c_{v}.png' if id=='yuki' else S+f'hull/{k[1]and int(k[1]):02d}_{v}.png',-1); m=mihon.put(m)
    else:
        f={0:'f',1:'s',2:'b',3:None}[v]
        if not f: return None
        m=cv2.imread(S+f't4/{k}_{f}.png',-1)
    a=big(m[...,3]>120); return m[...,:3],a
def fit(im,a,R): # 大きさと左右の位置だけ合わせる。形は変えない
    ys=np.where(a.sum(1)>2)[0]; h=ys[-1]-ys[0]+1; xs=np.where(a.any(0))[0]; cx=(xs[0]+xs[-1])/2; best=(0,)
    r4=cv2.resize(R.astype(np.uint8),(250,300),interpolation=cv2.INTER_AREA)>0
    for q in np.arange(.94,1.061,.02):
        for fl in (1,):
            for dx in range(-90,91,10):
                for dy in (-24,0,24) if q!=1 else (-12,0,12):
                    s=1200*q/h/4; M=np.float32([[fl*s,0,125+dx/4-fl*cx*s],[0,s,300-ys[-1]*s+dy/4]]); w=cv2.warpAffine(a.astype(np.uint8),M,(250,300))>0; i=(w&r4).sum()/(w|r4).sum()
                    if i>best[0]: best=(i,M*4)
    M=best[1].copy(); M[:,:2]=best[1][:,:2]; return cv2.warpAffine(im,M,(1000,1200),flags=cv2.INTER_AREA),cv2.warpAffine(a.astype(np.uint8),M,(1000,1200))>0
def heat(e,m,t): c=cv2.applyColorMap((np.clip(e/t,0,1)*255).astype(np.uint8),cv2.COLORMAP_INFERNO); c[~m]=40; return c
def blur(x,m,s=9): w=cv2.GaussianBlur(m.astype(np.float32),(0,0),s)+1e-4; return cv2.GaussianBlur(x*m[...,None],(0,0),s)/w[...,None]
def run(id):
    res={}; rows=[]
    for v in ((0,1,2,3) if N[id][0]=='h' else (0,1,2)):
        R=ref(id,v)
        if R is None: continue
        ri,ra=R; best=None
        for u in ((v,) if v in(0,2) else (1,3)) :
            m=cv2.imread(S+f'hakaru/out/{id}_{u}.png',-1); c=fit(m[...,:3],m[...,3]>100,ra); j=(c[1]&ra).sum()/(c[1]|ra).sum(); best=(j,)+c if best is None or j>best[0] else best
        _,gi,ga=best; I=ra&ga; iou=I.sum()/(ra|ga).sum(); A,B=blur(lab(ri),I),blur(lab(gi),I); dL=float((B-A)[I][:,0].mean()); D=B-A; e=np.sqrt((D**2).sum(2)); D2=D.copy(); D2[...,0]-=dL; e2=np.sqrt((D2**2).sum(2)); d={'輪郭':round(iou*100,1),'明るさ':round(dL,1),'色のずれ':round(float(e2[I].mean()),1)}; ob={}
        for n,a,b in OB:
            s=np.s_[int(a*1200):int(b*1200)]; r,g=ra[s],ga[s]; k=I[s]; t=(D[s][k].mean(0) if k.any() else np.zeros(3)); ob[n]=[round(100*float((r&~g).sum()/max(r.sum(),1))),round(100*float((g&~r).sum()/max(r.sum(),1))),*[round(float(x)) for x in t]]
        d['部位（欠け％,はみ出し％,明,赤緑,黄青）']=ob
        if v==0:
            sy=lambda i,a:(lambda f,g:float((np.abs(lab(i)-lab(f))[a&g].mean())))(i[:,::-1],a[:,::-1]); cen=lambda a:int(np.median(np.where(a[:200])[1])); 
            def roll(i,a): c=cen(a); return np.roll(i,500-c,1),np.roll(a,500-c,1)
            ka=lambda i,a:(lambda i,a:(a&a[:,::-1]).sum()/(a|a[:,::-1]).sum())(*roll(i,a)); d['左右の形 設定画/立体']=[round(100*float(ka(ri,ra))),round(100*float(ka(gi,ga)))]
        res['前左後右'[v]]=d
        ov=np.full((1200,1000,3),40,np.uint8); ov[I]=(150,150,150); ov[ra&~ga]=(60,60,240); ov[ga&~ra]=(240,150,40); P=[np.where(ra[...,None],ri,40),np.where(ga[...,None],gi,40),ov,heat(e,I,60)]; rows.append(np.hstack([cv2.resize(p[:,130:870],(333,540),interpolation=cv2.INTER_AREA) for p in P]).astype(np.uint8))
    while len(rows)%2: rows.append(rows[0]*0)
    cv2.imwrite(S+f'hakaru/z_{id}.jpg',np.vstack([np.hstack(rows[k:k+2]) for k in range(0,len(rows),2)])); return id,res
if __name__=='__main__':
    from multiprocessing import Pool
    ids=sys.argv[1:] or list(N); cv2.setNumThreads(1); f=S+'hakaru/kekka.json'; K=json.load(open(f)) if os.path.exists(f) else {}
    with Pool(3) as p:
        for id,r in p.imap(run,ids):
            K[id]=r; print(JP[id],id,' '.join(f"{v}:輪郭{d['輪郭']} 明{d['明るさ']:+} 色{d['色のずれ']}" for v,d in r.items()),r['前'].get('左右の形 設定画/立体'))
    json.dump(K,open(f,'w'),ensure_ascii=False)
