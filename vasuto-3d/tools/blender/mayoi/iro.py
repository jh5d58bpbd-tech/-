# マヨイの布・髪・革の絵（2048）。色は本人の設定画（docs/mayoi-katachi.png）から取り、にじみと模様を水彩のように描く
# 使い方: python iro.py 設定画.png 出力.webp
import sys,numpy as np,cv2
from PIL import Image
S=cv2.cvtColor(cv2.imread(sys.argv[1]),cv2.COLOR_BGR2RGB); SS=3; R=np.random.default_rng(3); O=np.zeros((2048,2048,3),np.float32)
def fb(h,w,cx,cy,seed,o=5):
    """むら。cx,cy は横とたての細かさ"""
    r=np.random.default_rng(seed); z=np.zeros((h,w),np.float32); a=.5
    for i in range(o): g=r.random((max(2,int(cy*2**i)+2),max(2,int(cx*2**i)+2)),np.float32); z+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); a*=.5
    z-=z.min(); return z/z.max()
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,k:np.asarray(a,np.float32)*(1-k[...,None])+np.asarray(b,np.float32)*k[...,None]
def fuchi(k,w=.06): # 水彩の、にじみの縁に残る濃い線
    return np.exp(-((k-.5)/w)**2)
SHI,AWA,AOI,AI,KON,MUR=(238,233,234),(196,206,232),(132,152,206),(66,70,146),(40,42,92),(92,90,182); SAB=(206,160,120); BEN=(186,48,44)
def line(im,p,col,w,al=.9,tap=True):
    """筆の線。両はしを細く"""
    p=np.asarray(p,float); h,ww=im.shape[:2]; m=np.zeros((h,ww),np.uint8); n=len(p)
    for i in range(n-1): t=i/(n-1); q=max(1,int(round(w*(.45+.55*np.sin(np.pi*t)) if tap else w))); cv2.line(m,tuple((p[i]*16).astype(int)),tuple((p[i+1]*16).astype(int)),255,q,cv2.LINE_AA,4)
    k=(m/255.*al)[...,None]; im[:]=im*(1-k)+np.array(col,np.float32)*k
def sp(P,n=60):
    P=np.asarray(P,float); m=len(P); t=np.linspace(0,m-1,n); i=np.minimum(t.astype(int),m-2); f=(t-i)[:,None]; g=lambda j:P[np.clip(j,0,m-1)]; a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def musubi(im,x,y,s,w,a=0.,col=BEN): # 糸の結び模様：輪が三つと、長い尾
    c,q=np.cos(a),np.sin(a); T=lambda P:[(x+(u*c-v*q)*s,y+(u*q+v*c)*s) for u,v in P]
    line(im,sp(T([(0,0),(-.55,-.5),(-.35,-1.05),(.1,-.75),(0,0),(.5,-.55),(1.0,-.45),(.75,.1),(0,0),(-.6,.25),(-.85,.75),(-.3,.8),(0,0)]),120),col,w,.85,False); line(im,sp(T([(0,0),(.25,.7),(-.1,1.4),(.3,2.2),(.05,3.0)])),col,w,.85); line(im,sp(T([(0,0),(-.3,.9),(-.7,1.5),(-.75,2.3)])),col,w*.8,.8)
def tsuki(im,x,y,r,a,col=AOI,al=.55): # 三日月
    h,w=im.shape[:2]; yy,xx=np.mgrid[0:h,0:w]; d=np.hypot(xx-x,yy-y); e=np.hypot(xx-x-np.cos(a)*r*.42,yy-y-np.sin(a)*r*.42); k=ss(r+1,r-1,d)*ss(r*.80-1,r*.80+1,e)*al; im[:]=mix(im,col,k.astype(np.float32))
def hana(im,x,y,r,a,col=SHI,al=.8):
    for j in range(5): b=a+j*1.2566; cv2.ellipse(im,(int(x+np.cos(b)*r*.55),int(y+np.sin(b)*r*.55)),(max(1,int(r*.52)),max(1,int(r*.34))),np.degrees(b),0,360,tuple(float(np.array(col)[q]*al+im[min(im.shape[0]-1,max(0,int(y))),min(im.shape[1]-1,max(0,int(x)))][q]*(1-al)) for q in range(3)),-1,cv2.LINE_AA)
def sabi(im,n,seed): # 小さなさび色のしみ
    r=np.random.default_rng(seed); h,w=im.shape[:2]
    for _ in range(n): x,y=r.uniform(0,w),r.uniform(0,h); q=r.uniform(1.5,5); k=np.zeros((h,w),np.float32); cv2.ellipse(k,(int(x),int(y)),(int(q*1.2)+1,int(q*.7)+1),r.uniform(0,180),0,360,1.,-1,cv2.LINE_AA); im[:]=mix(im,SAB,k*r.uniform(.25,.75))
def shiroji(h,w,seed,sx,ai0=.0,ai1=.55): # 白い着物の地：たてに流れる淡い藍のにじみ
    v=np.linspace(0,1,h)[:,None]; a=fb(h,w,sx,2.2,seed); b=fb(h,w,sx*2.2,3,seed+1); k=ss(.40,.66,a*.7+b*.3+(ai0+(ai1-ai0)*v**1.4)*.42-.10); im=mix(np.full((h,w,3),SHI,np.float32),AWA,k*.75); k2=ss(.56,.74,a*.45+b*.55+(ai0+(ai1-ai0)*v**1.6)*.36-.10); im=mix(im,AOI,k2*.62); im=mix(im,(120,136,190),fuchi(k,.10)*.16+fuchi(k2,.1)*.22); st=fb(h,w,sx*9,1.3,seed+2); im*=(.94+.10*st)[...,None]; return im+(fb(h,w,w/26,h/26,seed+5,3)-.5)[...,None]*9
def shiwa(im,n,seed,col,al=.35,y0=(0,.5),l=(.25,.8),w=(1,3)): # 筆のしわ線
    r=np.random.default_rng(seed); h,ww=im.shape[:2]
    for _ in range(n): x=r.uniform(0,ww); y=r.uniform(*y0)*h; L=r.uniform(*l)*h; d=r.uniform(-.06,.06)*L; line(im,sp([(x,y),(x+d*.4+r.normal(0,4),y+L*.35),(x+d*.8+r.normal(0,5),y+L*.7),(x+d,y+L)],26),col,r.uniform(*w),al*r.uniform(.5,1))
def put(im,x0,y0): O[y0:y0+im.shape[0],x0:x0+im.shape[1]]=np.clip(im,0,255)
# 外の白い着物。u は左前から後ろをまわって右前まで
h,w=640,2048; im=shiroji(h,w,11,13,.05,.80); u=np.linspace(0,1,w)[None,:]; v=np.linspace(0,1,h)[:,None]; bk=np.exp(-((u-.44)/.20)**2); k=ss(.25,.85,bk*(.75-.55*v)+.42*fb(h,w,9,2,17)*bk); im=mix(im,(112,136,202),(k*.55).astype(np.float32)); shiwa(im,150,5,(120,130,176),.42); shiwa(im,46,6,(84,90,140),.35,w=(1,2)); sabi(im,90,7)
r=np.random.default_rng(21)
for _ in range(22): tsuki(im,r.uniform(0,w),r.uniform(.16,.86)*h,r.uniform(13,26),r.uniform(0,6.28),AOI,r.uniform(.35,.65))
for _ in range(95): x,y=r.uniform(0,w),r.uniform(0,h); hana(im,x,y,r.uniform(3,7),r.uniform(0,6),(246,243,244) if r.random()<.6 else (150,168,216),.7)
for x in (150,420,905,1010,1390,1640,1870): line(im,sp([(x,40),(x+r.normal(0,16),200),(x+r.normal(0,26),380),(x+r.normal(0,30),600)],70),(186,74,70),2.0,.62)
put(im,0,0)
# 内の藍の裂け布
h,w=384,1024; a=fb(h,w,12,2,31); b=fb(h,w,24,3,32); v=np.linspace(0,1,h)[:,None]; im=mix(np.full((h,w,3),(98,112,172),np.float32),(104,104,184),ss(.35,.7,a)); im=mix(im,(150,166,216),ss(.58,.80,b*.6+a*.4-.06*v)*.75); im=mix(im,(66,74,136),ss(.55,.85,1-a)*.5); im=mix(im,(226,224,236),ss(.70,.84,fb(h,w,18,1.5,35))*.6); shiwa(im,110,8,(40,44,98),.45); shiwa(im,40,9,(190,200,236),.4,w=(1,2)); r=np.random.default_rng(5)
for _ in range(70): hana(im,r.uniform(0,w),r.uniform(0,h),r.uniform(2,5),r.uniform(0,6),(214,216,238),.6)
put(im,0,640)
# 羽織：藍に白い花と赤い糸。0〜.62 が胴、.64〜 が袖
h,w=384,1024; a=fb(h,w,7,3,41); b=fb(h,w,16,6,42); im=mix(np.full((h,w,3),(62,64,140),np.float32),(88,88,178),ss(.38,.72,a)); im=mix(im,(42,44,100),ss(.55,.85,1-b)*.6); im=mix(im,(104,122,196),ss(.66,.86,b)*.45); shiwa(im,70,12,(32,34,84),.5); shiwa(im,26,13,(130,138,206),.35,w=(1,2)); r=np.random.default_rng(15)
for _ in range(120): hana(im,r.uniform(0,w),r.uniform(0,h),r.uniform(2.5,7),r.uniform(0,6),(206,206,232),.66)
for x in (690,790,905,985): line(im,sp([(x,4),(x+r.normal(0,12),120),(x+r.normal(0,16),250),(x+r.normal(0,14),380)],50),(196,58,56),2.6,.85); musubi(im,x+6,150+r.uniform(-30,60),24,2.4,r.uniform(-.5,.5),(196,58,56))
for x in (22,612): line(im,sp([(x,10),(x+5,150),(x-4,380)],40),(196,58,56),2.6,.8)
line(im,[(0,h-7),(w,h-7)],(36,38,88),4,.8,False); put(im,1024,640)
# 左の長い袖：白地に赤い糸の結び。外がわ（u=.75）と後ろに大きく
h,w=512,1024; im=shiroji(h,w,51,6,.0,.34); shiwa(im,60,17,(134,142,184),.45); sabi(im,46,18); r=np.random.default_rng(25)
for x,y,s,a in((700,235,56,.25),(845,290,46,-.3),(520,310,38,.2),(330,330,44,-.2),(140,300,40,.3),(955,345,34,.1)): musubi(im,x,y,s,3.4,a); line(im,sp([(x+20,y-s*1.1),(x-10,y-s*2),(x+14,y-s*3.2),(x,0)],50),BEN,2.2,.6)
for _ in range(16): hana(im,r.uniform(0,w),r.uniform(0,h),r.uniform(3,6),r.uniform(0,6),(162,178,220),.7)
for _ in range(9): # 生地をさまよう細い赤い糸
    x=r.uniform(0,w); y=r.uniform(.45,.85)*h; line(im,sp([(x+r.normal(0,46),y+r.normal(0,44)) for _ in range(6)],90),BEN,1.4,.7)
for _ in range(160): cv2.circle(im,(int(r.uniform(0,w)),int(r.uniform(0,h))),int(r.uniform(1,2.4)),(250,250,252),-1,cv2.LINE_AA)
line(im,[(0,h-5),(w,h-5)],(150,140,160),3,.6,False); put(im,0,1024)
# 右の袖：濃い藍に、雨装の薄い布がかかる。上は藍、ひじから下は薄い布が目立つ。赤い糸はかすかに
h,w=512,1024; v=np.linspace(0,1,h)[:,None]; a=fb(h,w,6,2.2,61); b=fb(h,w,15,3,62); ji=mix(np.full((h,w,3),(50,54,126),np.float32),(78,82,168),ss(.35,.7,a)); usu=mix(np.full((h,w,3),(138,152,208),np.float32),(208,214,238),ss(.42,.72,b*.6+a*.4)); k=ss(.16,.60,v+.30*(b-.5))*(.50+.40*ss(.35,.75,b)); im=mix(ji,usu,k.astype(np.float32)); im=mix(im,(74,84,150),fuchi(ss(.42,.72,b*.6+a*.4),.1)*.3); shiwa(im,80,19,(34,38,92),.5); shiwa(im,40,20,(196,206,238),.4,y0=(.2,.6),w=(1,2))
for x,y,s,a_ in((700,250,52,.25),(450,300,42,-.3),(230,290,40,.2),(900,330,36,.1)): musubi(im,x,y,s,2.8,a_,(150,62,92))
put(im,1024,1024)
# 髪：16本の細い束の柄。銀がかった淡い藤の青
h,w=512,1024; im=np.zeros((h,w,3),np.float32); n=16; cw=w//n
for j in range(n):
    r=np.random.default_rng(80+j); x=np.linspace(0,1,cw)[None,:]; v=np.linspace(0,1,h)[:,None]; z=np.zeros((h,cw),np.float32)
    for i in range(26): c=r.uniform(-.05,1.05); bd=r.normal(0,.05); q=r.uniform(.008,.05); z+=r.choice([-1,1],p=[.52,.48])*r.uniform(.3,1)*np.exp(-((x-c-bd*np.sin(v*3.1+i))/q)**2)*(.6+.4*np.sin(v*r.uniform(2,7)+i))
    for i in range(34): c=r.uniform(0,1); q=r.uniform(.004,.010); bd=r.normal(0,.04); z+=r.choice([-1.5,1.1],p=[.55,.45])*r.uniform(.4,1)*np.exp(-((x-c-bd*np.sin(v*2.3+i))/q)**2)*(.55+.45*np.sin(v*r.uniform(2,6)+i*2)) # 一本ずつの細い筋
    z=np.clip(z*.36+.5,0,1); base=np.array([170,180,210.])+r.normal(0,4,3)*np.array([1,1,.6]); c=mix(np.full((h,cw,3),base*.50,np.float32),base*1.0,ss(.1,.55,z)); c=mix(c,np.minimum(base*1.0+34,250),ss(.58,.95,z)*.85); c*=(1-.20*np.abs(x*2-1)**4)[...,None]; im[:,j*cw:(j+1)*cw]=c
put(im,0,1536)
# 藍の布（ズボン・帯・えり）
h=w=512; a=fb(h,w,7,3,91); b=fb(h,w,26,2,92); im=mix(np.full((h,w,3),(62,70,120),np.float32),(84,94,152),ss(.35,.7,a)); im=mix(im,(42,48,92),ss(.5,.8,1-b)*.5); im=mix(im,(110,122,178),ss(.7,.9,b)*.35); shiwa(im,46,23,(30,34,74),.45,w=(1,2)); im+=(fb(h,w,60,60,93,2)-.5)[...,None]*12; put(im,1024,1536)
h=w=256; a=fb(h,w,4,4,101); b=fb(h,w,22,3,102); im=mix(np.full((h,w,3),(232,229,234),np.float32),(190,198,222),ss(.45,.8,a)*.7); im*=(.92+.12*b)[...,None]; shiwa(im,18,24,(140,146,180),.4,w=(1,2)); put(im,1536,1536)
a=fb(h,w,5,5,111); b=fb(h,w,9,5,112,3); im=mix(np.full((h,w,3),(48,52,68),np.float32),(70,76,98),ss(.4,.75,a)); im=mix(im,(26,28,40),ss(.55,.85,b)*.45); im=mix(im,(112,120,146),ss(.80,.95,b)*.4); put(im,1792,1536)
q=128; put(np.full((q,q,3),(240,208,192),np.float32)+(fb(q,q,3,3,121)-.5)[...,None]*8,1536,1792)
a=fb(q,q,5,9,131); put(mix(np.full((q,q,3),(176,164,140),np.float32),(226,216,190),ss(.4,.8,a))*(1-.3*ss(.6,.9,1-a))[...,None],1664,1792)
a=fb(q,q,3,40,141,3); put(mix(np.full((q,q,3),(196,46,44),np.float32),(140,26,34),ss(.45,.8,a)),1792,1792); put(np.full((q,q,3),255,np.float32),1920,1792)
v=np.linspace(0,1,128)[:,None]; a=fb(128,512,10,16,151); im=mix(np.full((128,512,3),(200,200,214),np.float32),(238,236,240),ss(.3,.8,a*.5+v*.5)); im*=(1-.14*(np.sin(v*70+a*5)>.6)*(1-v))[...,None]; put(im,1536,1920)
Image.fromarray(np.clip(O,0,255).astype(np.uint8)).save(sys.argv[2],quality=90,method=6)
