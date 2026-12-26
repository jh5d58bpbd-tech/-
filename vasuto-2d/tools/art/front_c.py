import sys,cv2,numpy as np; sys.path.insert(0,'.'); from paint import *; from PIL import Image
c=exr('r/front_f.exr')['Combined']; a=np.clip(c[...,3],0,1); r=c[...,:3]/np.maximum(a,.02)[...,None]; s=grade(srgb(tone(r*.62)),1.0,(.05,.035,.09)).astype(np.float32)
k=kuwahara(s,3); k=cv2.GaussianBlur(k*a[...,None],(0,0),1.6)/np.maximum(cv2.GaussianBlur(a,(0,0),1.6),.02)[...,None]; A=cv2.GaussianBlur(a,(0,0),1.9)
Image.fromarray((np.dstack([k,A]).clip(0,1)*255).astype(np.uint8)).save('art/front.webp',quality=86,method=5)
bg=np.array([.45,.35,.6]); Image.fromarray(((k*A[...,None]+bg*(1-A[...,None])).clip(0,1)*255).astype(np.uint8)).save('front_v.jpg')
