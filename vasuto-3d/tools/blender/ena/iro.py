# エナの髪・花・札・組ひも・房の絵（1024）。色は設定画 11-ena-fixed.jpg から
# 使い方: python iro.py 出力.webp
import sys,numpy as np,cv2
from PIL import Image
O=np.zeros((1024,1024,3),np.float32); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,k:np.asarray(a,np.float32)*(1-k[...,None])+np.asarray(b,np.float32)*k[...,None]
def fb(h,w,cx,cy,seed,o=4):
    r=np.random.default_rng(seed); z=np.zeros((h,w),np.float32); a=.5
    for i in range(o): z+=a*cv2.resize(r.random((max(2,int(cy*2**i)+2),max(2,int(cx*2**i)+2)),np.float32),(w,h),interpolation=cv2.INTER_CUBIC); a*=.5
    z-=z.min(); return z/z.max()
h,cw=512,64
for j in range(16):
    r=np.random.default_rng(80+j); x=np.linspace(0,1,cw)[None,:]; v=np.linspace(0,1,h)[:,None]; z=np.zeros((h,cw),np.float32)
    for n,q0,q1,s,am in((26,.008,.05,.05,1.),(34,.004,.010,.04,1.35)):
        for i in range(n): c=r.uniform(-.05,1.05); bd=r.normal(0,s); q=r.uniform(q0,q1); z+=r.choice([-am,am],p=[.52,.48])*r.uniform(.3,1)*np.exp(-((x-c-bd*np.sin(v*3.1+i))/q)**2)*(.6+.4*np.sin(v*r.uniform(2,7)+i))
    z=np.clip(z*.36+.5,0,1); base=np.array([60,58,112.])+r.normal(0,4,3); c=mix(np.full((h,cw,3),base*.30,np.float32),base,ss(.1,.55,z)); c=mix(c,(106,102,166),ss(.60,.97,z)*.75); c=mix(c,(76,66,130),(ss(.55,1,v)*.25*np.ones((1,cw))).astype(np.float32)); O[:512,j*cw:(j+1)*cw]=c*(1-.20*np.abs(x*2-1)**4)[...,None]
h=w=256; v=np.linspace(0,1,h)[:,None]; x=np.abs(np.linspace(-1,1,w))[None,:]; c=mix(np.full((h,w,3),(240,232,218),np.float32),(252,248,240),ss(.3,.8,fb(h,w,4,3,1))); c=mix(c,(206,180,140),(np.exp(-v/.13)*.9*np.ones((1,w))).astype(np.float32)); k=(np.exp(-(x/.05)**2)*.35+np.exp(-((x-.35-.3*v)/.03)**2)*.2)*(1-v)**.5; c=mix(c,(190,174,160),k.astype(np.float32)); c=mix(c,(196,180,170),ss(.86,1,x)*.55*np.ones((h,1),np.float32)); O[512:768,:256]=c
c=mix(np.full((256,128,3),(226,214,192),np.float32),(244,236,220),fb(256,128,5,9,3)); r=np.random.default_rng(5) # 札。読める文字にはしない
for i in range(9): y=34+i*23; cv2.polylines(c,[np.array([(64+r.integers(-20,20),y+r.integers(-8,9)) for _ in range(5)],np.int32)],False,(84,76,84),3,cv2.LINE_AA)
cv2.rectangle(c,(3,3),(124,252),(168,150,128),3); O[512:768,256:384]=c
yy,xx=np.mgrid[0:256,0:128]; O[512:768,384:512]=mix(np.full((256,128,3),(122,24,34),np.float32),(186,46,50),(.5+.5*np.sin((yy+xx*1.0)*.20)).astype(np.float32))
f=fb(256,256,46,1,7); c=mix(np.full((256,256,3),(70,84,160),np.float32),(136,152,222),ss(.3,.75,f)); c[:54]*=.86; O[512:768,512:768]=c
O[512:768,768:1024]=mix(np.full((256,256,3),(168,148,122),np.float32),(232,220,200),ss(.35,.7,fb(256,256,8,5,9)))
O[768:]=(60,58,112); Image.fromarray(np.clip(O,0,255).astype(np.uint8)).save(sys.argv[1],quality=90,method=6)
