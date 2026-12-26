import numpy as np,cv2,random,math,sys; sys.path.insert(0,'.'); from paint import *
from PIL import Image,ImageDraw
O='art/'; rng=np.random.default_rng(3)
def fbm(h,w,sx,sy,o=6,seed=0,p=.55):
    r=np.random.default_rng(seed); a=np.zeros((h,w),np.float32); k=1;t=0
    for i in range(o):
        gw,gh=max(2,int(w/sx*2**i)),max(2,int(h/sy*2**i))
        if gw>w or gh>h: break
        n=r.random((gh+3,gw+1),np.float32); n[:,-1]=n[:,0]; n=cv2.copyMakeBorder(n,0,0,2,2,cv2.BORDER_WRAP); yy,xx=np.mgrid[0:h,0:w].astype(np.float32); a+=k*cv2.remap(n,xx/w*gw+2,yy/h*gh+1,cv2.INTER_CUBIC); t+=k; k*=p
    a/=t; lo,hi=np.percentile(a[::4,::4],[1,99]); return np.clip((a-lo)/(hi-lo),0,1)
def hx(s): return np.array([int(s[i:i+2],16)/255 for i in(1,3,5)],np.float32)
def grad(h,stops):
    y=np.linspace(0,1,h); return np.stack([np.interp(y,[s[0] for s in stops],[hx(s[1])[c] for s in stops]) for c in range(3)],-1).astype(np.float32)
def save(n,rgb,a=None,q=90):
    im=(np.clip(rgb,0,1)*255+.5).astype(np.uint8)
    if a is not None: im=np.dstack([im,(np.clip(a,0,1)*255+.5).astype(np.uint8)])
    Image.fromarray(im).save(O+n+'.png')
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def sky(n,stops,cc,seed,cover=.52):
    H,W=1500,2048; g=grad(H,stops)[:,None].repeat(W,1); y=np.linspace(0,1,H)[:,None]
    st=np.zeros((H,W),np.float32); r=random.Random(seed)
    for _ in range(1100): 
        x,yy=r.randrange(W),int(r.random()**1.3*H*.62); s=r.random()**3; cv2.circle(st,(x,yy),1 if s<.6 else 2,.25+s*.8,-1,cv2.LINE_AA)
    for _ in range(16):
        x,yy=r.randrange(60,W-60),r.randrange(60,int(H*.5)); L=r.randrange(7,15); cv2.line(st,(x-L,yy),(x+L,yy),.5,1,cv2.LINE_AA); cv2.line(st,(x,yy-L),(x,yy+L),.5,1,cv2.LINE_AA)
    st=st+cv2.GaussianBlur(st,(0,0),3)*1.4; g=g+st[...,None]*np.array([.95,.95,1.])*(1-y[...,None]*1.1).clip(0,1)
    f=fbm(H,W,900,230,7,seed+1,.52)*.7+fbm(H,W,1500,420,4,seed+9)*.3; d=smooth(cover,cover+.13,f); f2=cv2.GaussianBlur(f,(0,0),2.5); lit=np.clip((np.roll(f2,-16,0)-f2)*3.6+.42,0,1); c0,c1,c2=[hx(c) for c in cc]; col=c0*(1-lit[...,None])+c1*lit[...,None]; col=col+(c2-col)*smooth(.35,.75,y)[...,None]*.75
    k=(d*(.35+.6*lit)*.85)[...,None]; g=g*(1-k)+col*k; g=kuwahara(g.astype(np.float32),7)
    save(n,g); 
sky('sky_eki',[(0,'#0d0f3c'),(.22,'#1a2566'),(.4,'#26508e'),(.52,'#4a6fae'),(.62,'#a878b8'),(.72,'#f0a0a8'),(1,'#ffc89a')],('#33307a','#8a78c8','#ff9ab0'),1)
sky('sky_syo',[(0,'#0a0f38'),(.22,'#123062'),(.4,'#1c6090'),(.52,'#3a8cae'),(.62,'#9a80c0'),(.72,'#ea8ab0'),(1,'#ffb890')],('#23306e','#6a86c8','#f08ab8'),12,.56)
sky('sky_oku',[(0,'#0a0c34'),(.25,'#12306e'),(.42,'#1c78a0'),(.54,'#4ab0b8'),(.63,'#b8a0c8'),(.72,'#ffb4a0'),(1,'#ffd8a0')],('#24407e','#80b8d8','#ffb0b0'),23,.58)
sky('sky_d1',[(0,'#04142e'),(.3,'#0a2e52'),(.5,'#125a78'),(.62,'#2a8a98'),(.72,'#6ac0b8'),(1,'#a8e0d0')],('#0a2a4a','#3a7a98','#7ad0c8'),34,.5)
sky('sky_d2',[(0,'#12062e'),(.3,'#2a1456'),(.5,'#54287e'),(.62,'#8a3f98'),(.72,'#d070a8'),(1,'#ffb0b0')],('#26104e','#7a4aa8','#e080b8'),45,.5)
sky('sky_d3',[(0,'#080c38'),(.3,'#18267a'),(.5,'#3a50b0'),(.62,'#7a88d8'),(.72,'#c8b0e8'),(1,'#ffe0d0')],('#1c2a78','#8aa0e8','#d8c0f0'),56,.54)
# 手前の雲
for n,c0,c1,s in(('cloud_a','#2a2a72','#c08ad0',61),('cloud_b','#1c4a7a','#a8c8e8',72)):
    H,W=700,2048; f=fbm(H,W,620,120,7,s)*.8+fbm(H,W,1000,300,3,s+1)*.2; y=np.linspace(0,1,H)[:,None]; d=smooth(.56,.7,f)*smooth(0,.25,y)*smooth(1,.7,y); f2=cv2.GaussianBlur(f,(0,0),2.5); lit=np.clip((np.roll(f2,-14,0)-f2)*4+.4,0,1)[...,None]; col=hx(c0)*(1-lit)+hx(c1)*lit; col=kuwahara(col.astype(np.float32),5); save(n,col,cv2.GaussianBlur(d.astype(np.float32),(0,0),1.2)*.85)
# 月：海とくぼみ
def moon(n,c0,c1):
    N=1024; yy,xx=np.mgrid[0:N,0:N].astype(np.float32); u=(xx-N/2)/(N*.40); v=(yy-N/2)/(N*.40); r=np.sqrt(u*u+v*v); z=np.sqrt(np.clip(1-r*r,0,1)); sx=N/2+np.arcsin(np.clip(u,-1,1))*N*.3; sy=N/2+np.arcsin(np.clip(v,-1,1))*N*.3
    a=fbm(N,N,330,330,6,5); m=smooth(.5,.72,cv2.remap(a,sx,sy,1)); hts=np.zeros((N,N),np.float32); q=random.Random(8)
    for _ in range(210):
        cx,cy,cr=q.uniform(80,944),q.uniform(80,944),4+q.random()**4*46; d=np.sqrt((sx-cx)**2+(sy-cy)**2)/cr; hts+=np.where(d<1.5,np.exp(-((d-1)/.16)**2)*.8-np.where(d<1,(1-d*d)*.6,0),0)*min(1,cr/16)
    ray=np.zeros((N,N),np.float32)
    for cx,cy,L in((600,730,300),(380,430,150)):
        ang=np.arctan2(sy-cy,sx-cx); d=np.sqrt((sx-cx)**2+(sy-cy)**2); ray+=np.exp(-d/L*2.2)*(.4+.6*(np.sin(ang*9+np.sin(ang*4)*2)>.35))
    gx=cv2.Sobel(hts,5,1,0)+cv2.Sobel(hts,5,0,1); l=.97-.38*m+gx*.045+ray*.12; l*=(.62+.38*z**.45); col=hx(c1)*(1-l[...,None])*1.0+hx(c0)*l[...,None]; col=kuwahara(np.clip(col,0,1.2).astype(np.float32),4); al=1-smooth(.985,1.0,r); save(n,col,al)
moon('moon_a','#fff6e4','#b89ac8'); moon('moon_b','#dcfff6','#4a9ab0')
