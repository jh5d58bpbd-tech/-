# ヨイの後ろ髪（オリジナル）：えり足から結い上げた夜会巻きに、金の三日月の櫛。sho5.py のあと、kamie.py の前に: python ushiro5.py
import cv2,numpy as np,sys; sys.path.insert(0,'../t4'); from yoi5 import hana,KIN,KIN2,line
if not __import__('os').path.exists('I5_b_h0.png'): cv2.imwrite('I5_b_h0.png',cv2.imread('I5_b_h.png')); np.save('M5_b0.npy',np.load('M5_b.npy'))
b=cv2.imread('I5_b_h0.png').astype(np.float32); m=np.load('M5_b0.npy'); H,W=m.shape; rg=np.random.default_rng(3); A=lambda p:(np.asarray(p,float)+[0,40])*4
def sp(p,n=40): # なめらかな線
    p=np.array(p,float); t=np.linspace(0,1,len(p)); q=np.linspace(0,1,n); from scipy.interpolate import PchipInterpolator as I; return np.stack([I(t,p[:,0])(q),I(t,p[:,1])(q)],1)
top=sp([(440,100),(452,76),(470,60),(488,58),(510,64),(528,72),(545,86),(555,102),(561,118)]); nape=sp([(441,104),(443,130),(449,155),(460,177),(474,192),(487,201),(494,199),(502,206),(510,199),(517,201),(530,192),(544,177),(555,155),(560,132),(561,118)])
mk=np.zeros((H,W),np.uint8); cv2.fillPoly(mk,[(A(np.vstack([top,nape[::-1]]))*16).astype(np.int32)],255,cv2.LINE_AA,4)
o=np.zeros((H,W,3),np.float32)+np.array([24,18,21.]); al=mk.astype(np.float32)/255
def ke(p,w,c0,hi,pos,wd,tip=1.,a=None): # 一本の毛の束。pos のあたりが光る
    P=(A(p)*16).astype(np.int32); n=len(p)
    for i in range(n-1):
        t=i/(n-1); k=np.exp(-((t-pos)/wd)**2)*hi; c=np.array(c0)*(1-k)+np.array([96,128,176.])*k; ww=max(1,int(round(w*(1-(1-tip)*t)))); cv2.line(o,tuple(P[i]),tuple(P[i+1]),c.tolist(),ww,cv2.LINE_AA,4)
        if a is not None: cv2.line(a,tuple(P[i]),tuple(P[i+1]),1.,ww,cv2.LINE_AA,4)
col=lambda:np.array([26,20,23.])*rg.uniform(.6,1.9)+rg.uniform(-3,5)
seam=sp([(505,198),(500,172),(501,140),(507,108),(514,80)],60)
def sweep(side,n): # わきから結い目へ
    for s in rg.permutation(n)/n:
        q=nape[:20] if side<0 else nape[::-1][:20]; st=np.array([np.interp(s*len(q),np.arange(len(q)),q[:,j]) for j in(0,1)]); e=seam[int(np.clip(4+s**.8*0+(1-s)*50+rg.normal()*1.5,0,59))]; md=(st+e)/2+np.array([-side*0,-10-10*(1-s)])+rg.normal(size=2)*.8; md[0]+=side*6; h=rg.random()**2.2*(.75 if s<.75 else .35); ke(sp([st,md,e],26),rg.uniform(2,6),col(),h,.42+rg.normal()*.05,.17)
sweep(1,420); sweep(-1,460)
# 巻いた所。縦に、ふくらんで
shell=lambda u:sp([(507+2*u,199-3*u),(502+24*u,170),(503+31*u,138),(509+27*u,104),(516+12*u,80),(520+2*u,72)],30)
cv2.fillPoly(o,[(A(np.vstack([shell(0.),shell(1.08)[::-1]]))*16).astype(np.int32)],(20,15,18),cv2.LINE_AA,4); d=np.zeros((H,W),np.float32); cv2.polylines(d,[(A(shell(1.10))*16).astype(np.int32)],False,1.,14,cv2.LINE_AA,4); d=cv2.GaussianBlur(d,(0,0),7); o*=(1-.75*np.clip(d,0,1))[...,None]
for u in rg.permutation(240)/240: ke(shell(u+rg.normal()*.01),rg.uniform(2,5),col(),(rg.random()**1.6)*np.exp(-((u-.42)/.30)**2)*.95+.05,.50+rg.normal()*.04,.17)
ke(shell(0.),5,(12,9,11),0,.5,.1); ke(shell(1.02),4,(12,9,11),0,.5,.1)
# まるみ：ふちへ暗く
dt=cv2.distanceTransform((mk>127).astype(np.uint8),cv2.DIST_L2,5); o*=(.42+.58*np.clip(dt/95,0,1)**.7)[...,None]
# おくれ毛
for p in([(484,198),(480,212),(484,224),(481,234)],[(520,198),(526,210),(523,222),(528,232)],[(470,187),(464,202),(467,213)],[(535,187),(542,199),(540,212)],[(497,200),(499,212),(496,220)],[(508,203),(506,214),(510,222)]): ke(sp(p,20),4,(30,23,26),.25,.4,.2,.25,al)
o=np.ascontiguousarray(o)
# 三日月の櫛と、小さな花
c=A([(513,84)])[0]; t=np.linspace(np.pi*1.08,np.pi*1.92,40); R=78; out=np.c_[c[0]+R*np.cos(t),c[1]+24+R*np.sin(t)]; inn=np.c_[c[0]+R*np.cos(t),c[1]+24+R*.58*np.sin(t)][::-1]; q=np.vstack([out,inn]); sh=np.zeros((H,W),np.float32); cv2.fillPoly(sh,[((q+[0,12])*16).astype(np.int32)],1.,cv2.LINE_AA,4); o*=(1-.6*cv2.GaussianBlur(sh,(0,0),8))[...,None]
o=np.ascontiguousarray(o); cv2.fillPoly(o,[(q*16).astype(np.int32)],(70,128,186),cv2.LINE_AA,4); cv2.polylines(o,[(q*16).astype(np.int32)],True,KIN2,4,cv2.LINE_AA,4); cv2.fillPoly(al,[(q*16).astype(np.int32)],1.,cv2.LINE_AA,4)
for a in np.linspace(np.pi*1.2,np.pi*1.8,5): cv2.circle(o,(int(c[0]+R*.80*np.cos(a)),int(c[1]+24+R*.80*np.sin(a))),7,(60,44,180),-1,cv2.LINE_AA); cv2.circle(o,(int(c[0]+R*.80*np.cos(a))-2,int(c[1]+22+R*.80*np.sin(a))),2,(210,214,250),-1,cv2.LINE_AA)
r5=np.random.default_rng(1)
for dx,dy,r,k in((66,8,30,1),(92,34,24,1),(48,42,20,1)): x,y=c[0]+dx,c[1]+24+dy-16; hana(o,x,y,r,k,np.random.default_rng([1,7,13][k%3]+dx)); cv2.circle(al,(int(x),int(y)),int(r*.9),1.,-1,cv2.LINE_AA)
keep=m&(np.arange(W)[None]<436*4) # 花と、かんざしは元の絵
keep=cv2.GaussianBlur(keep.astype(np.float32),(0,0),3); org=m.astype(np.float32); below=np.arange(H)[:,None]>(62+40)*4
# もとの後ろの絵のうち、頭の上の結い髪と左の飾りは残す
xx,yy=np.meshgrid(np.arange(W)/4.,np.arange(H)/4.-40); base=(xx>436)&(xx<600)&(yy>58); w=np.where(base,1.,0.); w=cv2.GaussianBlur(w.astype(np.float32),(0,0),5); a=al*w+0; a=np.where(base,al,a*al); res=b*(1-a[...,None])+o*a[...,None]; mm=(m&~base)|(al>.5)|(m&(xx<456)&(yy<206))|(m&base&(yy<np.interp(xx,top[:,0],top[:,1])+3))
cv2.imwrite('I5_b_h.png',res.clip(0,255).astype(np.uint8)); np.save('M5_b.npy',mm); g=lambda a_,m_:cv2.resize(np.where(m_[...,None],a_,(150,130,120)).astype(np.uint8)[0:1200,325*4:325*4+1200],(900,900),interpolation=cv2.INTER_AREA); cv2.imwrite('../ev/x7.jpg',np.hstack([g(b,m),g(res,mm)]))
