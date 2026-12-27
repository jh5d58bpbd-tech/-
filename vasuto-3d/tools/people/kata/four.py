import cv2,numpy as np,sys
k=sys.argv[1]; o=[]
for v in range(4):
    i=cv2.imread(f'n9/K{k}_{v}.png',cv2.IMREAD_UNCHANGED); 
    if i.shape[2]==4: a=i[:,:,3:]/255.; i=(i[:,:,:3]*a+np.array([60,40,60])*(1-a)).astype(np.uint8)
    for x in range(0,i.shape[1],100): cv2.line(i,(x,0),(x,i.shape[0]),(130,130,130),2 if x%500 else 5); cv2.putText(i,str(x),(x+3,34),0,1.1,(255,255,255),3)
    for y in range(0,i.shape[0],100): cv2.line(i,(0,y),(i.shape[1],y),(130,130,130),2 if y%500 else 5); cv2.putText(i,str(y),(3,y+34),0,1.1,(255,255,255),3)
    o.append(i)
print([i.shape for i in o]); r=np.vstack([np.hstack(o[:2]),np.hstack(o[2:])]); cv2.imwrite('ev/F.jpg',cv2.resize(r,None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA))
