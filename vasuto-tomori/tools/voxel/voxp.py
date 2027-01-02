import cv2,numpy as np,sys
for k in sys.argv[1:]:
    b=cv2.imread(f'ev/vx_{k}_b.png').astype(np.float32)/255
    m=b.max(2,keepdims=True); warm=np.clip((b[...,2:]-b[...,:1]-.28)*3,0,1); l=b*np.clip((m-.74)/.2,0,1)*(.25+.75*warm)
    g=sum(cv2.GaussianBlur(l,(0,0),s)*w for s,w in((8,.35),(28,.4),(70,.5)))
    o=1-(1-b)*(1-np.clip(g,0,1)); cv2.imwrite(f'ev/vx_{k}_c.png',(np.clip(o,0,1)*255).astype(np.uint8))
