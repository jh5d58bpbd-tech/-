# 4倍の設定画から人だけを切り抜く
import cv2,numpy as np,onnxruntime as O,sys
so=O.SessionOptions(); so.intra_op_num_threads=4; s=O.InferenceSession('v2/birefnet-general-lite.onnx',so); M=np.array([.485,.456,.406],np.float32); D=np.array([.229,.224,.225],np.float32)
W,H={},[]
C=dict(rino=(0,0,1000,1000),ena=(0,0,1000,1000),ren=(0,0,1040,1040),mori=(0,0,1040,1040),mayoi=(0,0,1260,1260))
for i in sys.argv[1:]:
    a=cv2.imread(f'ev/t4_{i}.png'); h,w=a.shape[:2]; al=np.zeros((h,w),np.float32); wt=np.zeros((h,w),np.float32)
    for box in (C[i],(0,h-w,w,h)):
        x0,y0,x1,y1=box; p=a[y0:y1,x0:x1]; g=np.clip(p.astype(np.float32)/255,0,1)**.6  # 暗い人を見つけやすくする
        q=cv2.resize(g[...,::-1],(1024,1024),interpolation=cv2.INTER_AREA); r=s.run(None,{'input_image':((q-M)/D).transpose(2,0,1)[None].astype(np.float32)})[0][0,0]
        if r.min()<0 or r.max()>1.01: r=1/(1+np.exp(-r))
        r=cv2.resize(r,(x1-x0,y1-y0),interpolation=cv2.INTER_CUBIC); k=np.ones_like(r)*(1 if box==C[i] else .15); al[y0:y1,x0:x1]+=r*k; wt[y0:y1,x0:x1]+=k
    al=(al/np.maximum(wt,1e-3)).clip(0,1); cv2.imwrite(f'ev/c4_{i}.png',np.dstack([a,(al*255).astype(np.uint8)]))
