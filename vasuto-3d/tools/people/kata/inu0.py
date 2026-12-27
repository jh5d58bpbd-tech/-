import cv2,numpy as np,sys; S='/tmp/claude-0/s/068880560709/scratchpad/'; exec(open(S+'v2/matte.py').read().split('R=json')[0])
t=cv2.imread(S+'up/sheet4.png'); print(t.shape); f=t.shape[1]/1206
B=dict(front=(84,176,386,530),side=(986,1184,584,768),back=(750,832,386,532),face=(826,992,586,762),right=(488,566,388,526))
o=[]
for n,(a,b,c,d) in B.items():
    c-=80;d-=80; i=t[int(c*f):int(d*f),int(a*f):int(b*f)]; hsv=cv2.cvtColor(i,cv2.COLOR_BGR2HSV); m=isn(i); b_=i.astype(float); pur=np.clip((b_[...,0]-b_[...,1]-22)/26,0,1)*(i.max(2)>58); m=np.maximum(m,cv2.GaussianBlur(cv2.morphologyEx(pur.astype(np.float32),cv2.MORPH_OPEN,np.ones((5,5))),(0,0),1.2)); 
    if n!='face': pass
    q=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)>.45).astype(np.uint8); nn,l,st,_=cv2.connectedComponentsWithStats(q); k=1+np.argmax(st[1:,4]); keep=cv2.dilate((l==k).astype(np.uint8),np.ones((5,5))); m=m*keep; cv2.imwrite(S+f'n9/inu_{n}.png',np.dstack([i,(m*255).clip(0,255).astype(np.uint8)])); print(n,i.shape,st[k])
    v=(i*m[...,None]+np.array([90,120,90])*(1-m[...,None])).astype(np.uint8)
    for x in range(0,v.shape[1],100): cv2.line(v,(x,0),(x,9999),(200,200,200),1); cv2.putText(v,str(x),(x,14),0,.45,(255,255,255),1)
    for y in range(0,v.shape[0],100): cv2.line(v,(0,y),(9999,y),(200,200,200),1); cv2.putText(v,str(y),(0,y+14),0,.45,(255,255,255),1)
    o.append(np.pad(v,((0,max(0,740-v.shape[0])),(0,8),(0,0))))
r=np.vstack([np.hstack(o[:3])[:, :1450],np.pad(np.hstack(o[3:]),((0,0),(0,2000),(0,0)))[:,:min(1450,sum(x.shape[1] for x in o[:3]))]]); cv2.imwrite(S+'ev/F.jpg',r)
