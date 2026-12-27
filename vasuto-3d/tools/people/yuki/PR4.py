"""立体から測った顔の位置（対称面から見た正面、fl.py の目盛り）→ 設定画「05 HEAD CLOSE-UP」の位置（1000角）。
絵の左半分は奥に隠れて縮んでいるので、よく見える右半分を中心線で左へも写す"""
import numpy as np
PR=[(690,292,629,476),(577,314,546,527),(806,268,714,419),(668,340,621,518),(688,238,615,446),
 (562,186,441,428),(668,160,543,369),(790,170,643,344),
 (505,292,443,574),(506,190,404,452),(512,40,446,250),
 (483,430,453,656),(482,487,471,699),(530,490,494,692),
 (482,611,521,769),(578,608,612,730),(482,584,512,751),(484,650,527,804),
 (497,745,572,848),(505,835,606,896),
 (850,420,815,600),(800,600,775,735),(670,790,690,860),(860,100,660,330),(900,230,725,395)]
POLY=[(466,150),(390,250),(300,400),(300,900),(530,876),(604,892),(665,858),(728,770),(775,661),(775,570),(742,490),(728,436),(690,398),(640,362),(600,320),(556,290),(500,200)]
# 鼻と口は、写さずに設定画の形のまま
MP=[(470,430,453,656),(480,487,472,697),(530,490,494,692),(425,476,437,697),(480,611,524,768),(368,600,461,777),(594,606,612,730),(480,584,514,750),(485,650,529,803),(497,745,572,848),(505,835,606,896),
 (580,380,540,600),(640,520,650,690),(620,700,650,820),(505,292,443,574),(400,540,420,735),(420,690,500,830)]
ss=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
cen=lambda y:np.interp(y,[-150,150,292,430,487,611,738,790],[520,508,505,483,482,482,497,502])
def fold(x,y):
    """中心線で折り返す。中心のきわは、なだらかに"""
    d=x-cen(y); return cen(y)+np.sqrt(d*d+9)-0
def slim(q0,q1,q2,x0):
    """頬とあごを、設定画の細さへ。前のほうだけ、なめらかに寄せる（単位は立体の高さ1）"""
    x,y=(q0-x0)*9000+500,480-(q1+.018)*9000; w=ss(330,600,y)*ss(-.052,-.012,q2)*(1-ss(900,1000,y)); d=(x-cen(y)); k=.15*ss(70,300,np.abs(d)); return -d*k*w/9000

def paint(img,gx,gy):
    """顔の色。右半分を中心線で写した顔へ、設定画の口もとだけを、まわりの色になじませて重ねる。返すのは色と、絵の範囲の重み"""
    import cv2; from scipy.interpolate import RBFInterpolator as I
    rm=lambda im,u:np.concatenate([cv2.remap(im,*[u[i:i+30000,k].astype(np.float32)[:,None] for k in (0,1)],1)[:,0] for i in range(0,len(u),30000)])
    pm=np.zeros((1000,1000),np.uint8); cv2.fillPoly(pm,[np.array(POLY,np.int32)],1); pm=cv2.GaussianBlur(cv2.erode(pm,np.ones((9,9))).astype(np.float32),(0,0),12)
    H,W,st,oy=2400,2000,8,250; Y,X=np.mgrid[0:H+1:st,0:W+1:st]; xs,ys=X.ravel()/2.,Y.ravel()/2.-oy
    def field(A,x):
        A=np.array(A,float); u=I(A[:,:2],A[:,2:],kernel='thin_plate_spline',smoothing=30.)(np.stack([x,ys],1)).reshape(X.shape+(2,)).astype(np.float32); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/st; return cv2.remap(u,xx,yy,1)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); d=np.abs(xx/2-cen(yy/2-oy)); A=np.array(PR,float); f0=field(PR,xs)
    fx=(cen(yy/2-oy)+np.sqrt(d*d+9)).astype(np.float32)*2; u=cv2.remap(f0,fx,yy,1); v=field(MP,xs)
    F=cv2.remap(img,u[...,0]*2,u[...,1]*2,2).clip(0,255).astype(np.uint8); G=cv2.remap(img,v[...,0]*2,v[...,1]*2,2).clip(0,255).astype(np.uint8); w=cv2.remap(pm,u[...,0],u[...,1],1)
    m=np.zeros((H,W),np.uint8); c=(int(482*2),int((616+oy)*2)); cv2.ellipse(m,c,(int(126*2),int(68*2)),0,0,360,255,-1); b=cv2.boundingRect(m); F=cv2.seamlessClone(G,F,m,(b[0]+b[2]//2,b[1]+b[3]//2),cv2.NORMAL_CLONE); m2=((d<17)&(yy/2-oy>90)&(yy/2-oy<250)).astype(np.uint8)*255; k=cv2.resize(F,None,fx=.25,fy=.25,interpolation=3); k=cv2.inpaint(k,cv2.resize(m2,(k.shape[1],k.shape[0]),interpolation=0),5,cv2.INPAINT_TELEA); k=cv2.resize(k,(W,H),interpolation=2); a=cv2.GaussianBlur(m2.astype(np.float32)/255,(0,0),5)[...,None]; F=(F*(1-a)+k*a).astype(np.uint8); cv2.imwrite('/tmp/claude-0/s/068880560709/scratchpad/ev/face_flat.png',F)
    q=np.stack([gx*2,(gy+oy)*2],1); return rm(F.astype(np.float32),q),rm(w,q)
