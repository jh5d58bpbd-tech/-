# ブーツを真っ黒から、設定画の藍の革へ。金具はそのまま → vasuto-3d/src/people/mayoi.webp（一度だけ）  python kutsu10.py 靴の面の場所.json
import json,cv2,numpy as np,sys
from PIL import Image
P='/home/user/-/vasuto-3d/src/people/mayoi.webp'; t=np.array(Image.open(P).convert('RGB')).astype(np.float32); H,W=t.shape[:2]; m=np.zeros((H,W),np.uint8)
for q in json.load(open(sys.argv[1])): cv2.fillConvexPoly(m,(np.array(q).reshape(3,2)*[W,H]).round().astype(np.int32),255)
m=cv2.dilate(m,np.ones((5,5),np.uint8)).astype(np.float32)/255; L=(t@np.array([.3,.55,.15]))/255; L=np.where(L>.5,.5+(L-.5)*.35,L); L=cv2.GaussianBlur(L.astype(np.float32),(0,0),.7)
k=np.clip(.07+.86*L,0,.62)[...,None]; ao=k*255*np.array([.86,.98,1.34]); kin=np.clip((t[...,0]-t[...,2]-14)/20,0,1)[...,None]; a=m[...,None]*(1-kin); Image.fromarray((t*(1-a)+ao*a).clip(0,255).astype(np.uint8)).save(P,quality=93,method=6)
