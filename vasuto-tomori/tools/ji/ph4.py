# 木の細かな明暗（Poly Haven、CC0）。縦に木目
import cv2,numpy as np,sys
D,i,O,rot=sys.argv[1:5]; S=512; a=cv2.resize(cv2.cvtColor(cv2.imread(f'{D}/{i}_Diffuse.jpg'),cv2.COLOR_BGR2GRAY),(S,S),interpolation=cv2.INTER_AREA).astype(np.float32); a=a if rot=='0' else a.T
t=np.tile(a,(3,3)); d=a-cv2.GaussianBlur(t,(0,0),12)[S:2*S,S:2*S]; d=np.clip(d,-1.7*d.std(),2.5*d.std()); cv2.imwrite(O,np.clip(128+d/d.std()*40,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,68])
