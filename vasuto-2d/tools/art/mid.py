import sys; src=open('city.py').read().split("def city(")[0]; exec(src)
def layer(W,H,S=2): im=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); return im,ImageDraw.Draw(im)
def fin(im,W,H): return np.asarray(im.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
def blobs(d,x,y,r,cols,n,q,S,sz=5,fl=.7):
    for i in range(n):
        a=q.uniform(0,6.28); k=r*q.random()**.45; px,py=x+math.cos(a)*k,y+math.sin(a)*k*fl; t=(py-y)/r; c=cols[min(len(cols)-1,max(0,int((t*.5+.5)*len(cols)+q.uniform(-.9,.9))))]; s=sz*q.uniform(.5,1.3); d.ellipse([(px-s)*S,(py-s*.6)*S,(px+s)*S,(py+s*.6)*S],fill=C(c)+(255,))
SK=['#ffd0ea','#ff9ed0','#e878b8','#a84a98','#6a3278']; GN=['#4a8a9a','#2a6a86','#1e4a70','#162e58','#141c44']
def mid(n,W,H,kind,seed):
    S=2; q=random.Random(seed); im,d=layer(W,H,S); el,e=layer(W,H,S)
    top=lambda x:H-150-(150*max(0,math.sin((x/W-.45)*3.3))**1.5+26*math.sin(x/170)+14*math.sin(x/61)) if kind!='flat' else H-120-18*math.sin(x/130)
    d.polygon([(0,H*S)]+[(x*S,top(x)*S) for x in range(0,W+8,8)]+[(W*S,H*S)],fill=C('#1a2050')+(255,))
    for x in range(0,W,16): blobs(d,x,top(x)+16,34,GN,26,q,S,6)
    for _ in range(int(W/16)):   # 斜面の家
        x=q.uniform(0,W); t=top(x); y=q.uniform(t+26,H-34); w=q.uniform(34,74); h=q.uniform(24,42); b=q.choice(['#3a3570','#4a3a78','#2e3468','#5a4078']); r_=q.choice(['#241f4c','#3a2450','#1c2850'])
        d.rectangle([x*S,(y-h)*S,(x+w)*S,y*S],fill=C(b)+(255,)); d.polygon([((x-7)*S,(y-h)*S),((x+w+7)*S,(y-h)*S),((x+w-8)*S,(y-h-13)*S),((x+8)*S,(y-h-13)*S)],fill=C(r_)+(255,)); d.line([((x-7)*S,(y-h)*S),((x+w+7)*S,(y-h)*S)],fill=C('#8a78b8')+(255,),width=S)
        for i in range(int(w/13)):
            if q.random()<.62: c=C(q.choice(['#ffc070','#ffd89a','#ff9a5a','#8ae0ff'])); e.rectangle([(x+4+i*13)*S,(y-h+8)*S,(x+11+i*13)*S,(y-h+20)*S],fill=c+(235,)); 
        if q.random()<.5: blobs(d,x+q.uniform(-20,w+20),y-4,q.uniform(14,26),q.choice([GN,GN,SK]),60,q,S,4)
    if kind=='river' or kind=='flat':
        for _ in range(26): x=q.uniform(0,W); y=H-q.uniform(26,60); d.line([(x*S,(H-4)*S),(x*S,(y-10)*S)],fill=C('#2a1c40')+(255,),width=4*S); blobs(d,x,y-26,q.uniform(34,60),SK,420,q,S,4.5)
    for x in range(10,W,46): y=H-q.uniform(14,30); c=q.choice(['#ff9ac0','#ffc070','#ffb060']); e.ellipse([(x-4)*S,(y-5)*S,(x+4)*S,(y+5)*S],fill=C(c)+(255,))
    a,l=fin(im,W,H),fin(el,W,H); y=np.linspace(0,1,H)[:,None,None]; col=a[...,:3]*(1-.38*y)+hx('#c878b0')*.38*y; col=kuwahara(col,3.5); lum=l[...,:3]*l[...,3:]; g=lum+cv2.GaussianBlur(lum,(0,0),5)*1.5+cv2.GaussianBlur(lum,(0,0),16)*1.3; save(n,1-(1-np.clip(col,0,1))*(1-np.clip(g,0,1)),np.clip(a[...,3],0,1))
def viaduct(n,W,H):
    """高架。電車は別の絵で走らせる"""
    S=2; q=random.Random(4); im,d=layer(W,H,S); el,e=layer(W,H,S); T=96; P=310
    d.rectangle([0,T*S,W*S,(T+46)*S],fill=C('#2a2a5c')+(255,)); d.rectangle([0,T*S,W*S,(T+7)*S],fill=C('#7a78c0')+(255,)); d.rectangle([0,(T+38)*S,W*S,(T+46)*S],fill=C('#1a1a44')+(255,))
    for x in range(0,W,31): d.line([(x*S,(T+7)*S),(x*S,(T+38)*S)],fill=C('#3e3e7a')+(255,),width=S)
    d.rectangle([0,(T-20)*S,W*S,(T-17)*S],fill=C('#4a4a88')+(255,)); [d.line([(x*S,(T-20)*S),(x*S,T*S)],fill=C('#4a4a88')+(255,),width=S) for x in range(0,W,15)]
    for i in range(-1,W//P+2):
        x=i*P+60; d.polygon([(a*S,b*S) for a,b in((x-26,T+46),(x+66,T+46),(x+48,T+92),(x+48,H),(x-8,H),(x-8,T+92))],fill=C('#2c2a5e')+(255,)); d.rectangle([(x-8)*S,(T+92)*S,(x+4)*S,H*S],fill=C('#6058a0')+(255,)); d.rectangle([(x+38)*S,(T+92)*S,(x+48)*S,H*S],fill=C('#1a1a44')+(255,))
        m=x+20; d.line([(m*S,(T)*S),(m*S,6*S)],fill=C('#34346c')+(255,),width=5*S); d.line([((m-46)*S,18*S),((m+10)*S,18*S)],fill=C('#34346c')+(255,),width=3*S); e.ellipse([(m-6)*S,(T+104)*S,(m+6)*S,(T+114)*S],fill=C('#ffc888')+(255,))
        for k in range(6): 
            gx=x+q.uniform(-60,110); [blobs(d,gx+q.uniform(-14,14),T+30+j*13,16-j*1.5,GN[:4],24,q,S,4) for j in range(q.randrange(2,7))]; q.random()<.6 and blobs(d,gx,T+34,18,SK[:3],30,q,S,3.4)
    for y in(26,34): d.line([(0,y*S),(W*S,y*S)],fill=C('#20204a')+(255,),width=S)
    a,l=fin(im,W,H),fin(el,W,H); col=kuwahara(a[...,:3],3); lum=l[...,:3]*l[...,3:]; g=lum+cv2.GaussianBlur(lum,(0,0),5)*1.5+cv2.GaussianBlur(lum,(0,0),18)*1.6; save(n,1-(1-np.clip(col,0,1))*(1-np.clip(g,0,1)),a[...,3])
def train(n):
    W,H=1900,130; S=2; im,d=layer(W,H,S); el,e=layer(W,H,S); L=460
    for c in range(4):
        x=10+c*(L+6); d.rounded_rectangle([x*S,20*S,(x+L)*S,110*S],radius=(18 if c in(0,3) else 6)*S,fill=C('#4a4a98')+(255,)); d.rectangle([(x+6)*S,24*S,(x+L-6)*S,32*S],fill=C('#8a88d8')+(255,)); d.rectangle([x*S,84*S,(x+L)*S,110*S],fill=C('#26265c')+(255,)); e.rectangle([(x+4)*S,78*S,(x+L-4)*S,82*S],fill=C('#ff6ac8')+(255,)); e.rectangle([(x+8)*S,17*S,(x+L-8)*S,19*S],fill=C('#50e8f0')+(200,))
        for i in range(9): u=x+18+i*48; dr=i in(2,6); e.rounded_rectangle([u*S,(38 if not dr else 36)*S,(u+(34 if not dr else 26))*S,(68 if not dr else 76)*S],radius=3*S,fill=C('#ffe0a0' if i%4 else '#fff0c8')+(255,)); 
        for i in range(9): 
            if (i*7+c*3)%4<2: u=x+30+i*48; e.ellipse([(u-5)*S,48*S,(u+5)*S,59*S],fill=C('#6a4a7a')+(255,)); e.rectangle([(u-8)*S,59*S,(u+8)*S,68*S],fill=C('#6a4a7a')+(255,))
    e.ellipse([(10+3*(L+6)+L-16)*S,64*S,(10+3*(L+6)+L-4)*S,76*S],fill=C('#fff8d8')+(255,))
    a,l=fin(im,W,H),fin(el,W,H); col=a[...,:3]*(1-l[...,3:])+l[...,:3]*l[...,3:]; col=kuwahara(col,2.2); lum=l[...,:3]*l[...,3:]; g=cv2.GaussianBlur(lum,(0,0),8)*.5; save(n,1-(1-np.clip(col,0,1))*(1-np.clip(g,0,1)),a[...,3])
a=sys.argv[1]
if a=='1': mid('mid_eki',2900,520,'river',5)
if a=='2': mid('mid_syo',2900,420,'flat',9); train('train')
if a=='3': viaduct('viaduct',3400,460)
