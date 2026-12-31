# レンの横：剣を、となりの布の写しで消す
import cv2,numpy as np,os,shutil
T='../t4/'
for a,b in((T+'c6_s.png',T+'c6_s_ken.png'),('I6_s.png','I6_s_ken.png')):
    if not os.path.exists(b): shutil.copy(a,b)
P=np.array([(424,640),(470,632),(520,624),(524,640),(530,690),(560,740),(688,1090),(690,1125),(660,1100),(520,780),(478,704),(424,694)],float); H=np.array([(388,488),(410,488),(436,560),(440,600),(424,590),(396,530)],float)
for f,u,y0 in((T+'c6_s',1,0),('I6_s',4,40)):
    a=cv2.imread(f+'_ken.png',-1); q=lambda d,e=0:cv2.warpAffine(a,np.float32([[1,0,d*u],[0,1,e*u]]),a.shape[1::-1],flags=cv2.INTER_NEAREST)
    m=cv2.fillPoly(np.zeros(a.shape[:2],np.uint8),[((P+[0,y0])*u).astype(np.int32)],255); m=cv2.dilate(m,np.ones((5*u,5*u))); w=cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),2*u)[...,None]; yy=np.arange(a.shape[0])[:,None,None]/u-y0
    t=np.clip((yy-735)/40,0,1); r=q(-100)*(1-t)+q(88)*t; z=np.clip((yy-960)/20,0,1); r=r*(1-z)+a*z; o=a*(1-w)+r*w; 
    if a.shape[2]==4: k=(m>0)&(np.arange(a.shape[0])[:,None]>955); o[k,3]=0; h=cv2.fillPoly(np.zeros(a.shape[:2],np.uint8),[H.astype(np.int32)],1)>0; o[h,3]=0
    cv2.imwrite(f+'.png',o.clip(0,255).astype(np.uint8))
a=cv2.imread(T+'c6_s.png',-1); cv2.imwrite('../ev/n6s.jpg',np.hstack([a[450:1200,350:800,:3],(a[450:1200,350:800,:3]*(a[450:1200,350:800,3:]/255.)).astype(np.uint8)]))
