"""4倍にした設定画を、これまでの切り出し（1024×1536）の2倍の座標へ合わせる"""
import cv2,numpy as np; S='/tmp/claude-0/s/068880560709/scratchpad/'
sh=cv2.imread(S+'up/sheet4.png'); print(sh.shape); X0={'front':(100,290),'back':(645,850),'side':(930,1130),'right':(340,540)}
for n,f in dict(front='yuki-1-front.png',back='yuki-3-back.png',side='yuki-4-left.png',right='yuki-2-right.png').items():
    a=cv2.imread(S+'tripo-yuki/'+f); al=np.abs(a.astype(int)-236).max(2)>18; x0,x1=X0[n]; c=sh[:1800,x0*4:x1*4]; g=cv2.cvtColor(c,6); best=(-1,)
    t0=cv2.cvtColor(a,6); 
    for s in np.arange(1.18,1.42,.004): # 切り出し1画素 = 4倍絵の s 画素
        q=cv2.resize(t0,None,fx=s/4,fy=s/4,interpolation=3); y0,y1,xa,xb=[int(v*s/4) for v in (400,1150,330,680)]; mq=cv2.resize(cv2.erode(al.astype(np.uint8),np.ones((9,9))),(q.shape[1],q.shape[0]),interpolation=0).astype(np.float32); r=cv2.matchTemplate(cv2.resize(g,None,fx=.25,fy=.25,interpolation=3).astype(np.float32),q[y0:y1,xa:xb].astype(np.float32),cv2.TM_CCOEFF_NORMED,mask=mq[y0:y1,xa:xb]); r[~np.isfinite(r)]=-1; v=r.max()
        if v>best[0]: p=np.unravel_index(r.argmax(),r.shape); best=(v,s,p[1]*4-330*s,p[0]*4-400*s)
    v,s,tx,ty=best; W=np.float32([[s,0,tx],[0,s,ty]]); 
    try:
        q=cv2.warpAffine(g,W,(1024,1536),flags=cv2.INTER_AREA|cv2.WARP_INVERSE_MAP); _,w2=cv2.findTransformECC(t0,q,np.eye(2,3,dtype=np.float32),cv2.MOTION_AFFINE,(3,60,1e-6),cv2.erode(al.astype(np.uint8),np.ones((9,9)))*255,5); W3=np.vstack([W,[0,0,1]])@np.vstack([w2,[0,0,1]]); W=W3[:2].astype(np.float32)
    except cv2.error as e: print('ecc',e)
    H=W.copy(); H[:,:2]/=2; o=cv2.warpAffine(c,H,(2048,3072),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP); A=cv2.resize(cv2.erode(al.astype(np.uint8),np.ones((5,5))).astype(np.float32),(2048,3072)); cv2.imwrite(S+f'y4/ref_{n}.png',np.dstack([o,(A*255).astype(np.uint8)])); d=np.abs(cv2.resize(o,(1024,1536),interpolation=3).astype(int)-a)[cv2.erode(al.astype(np.uint8),np.ones((9,9)))>0].mean(); print(n,best[:2],'diff',d)
