# ヨイの着物「宵の蝶」。設定画に無い、裾・背中・袖・帯・帯結びの柄を描く（オリジナル）。元の絵から受け継ぐのは、黒から臙脂への地、赤と金の花、薄紫の重ね、赤い花結び
# python yoi5.py で、描いた布を gara5_*.npy に。tate.py は nuru() を呼んで貼る
import cv2,numpy as np,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; Q=4
KURO=np.array([34,22,27.]); ENJI=np.array([46,24,104.]); AKA=(44,34,150); KIN=(92,158,206); KIN2=(128,196,236); FUJI=np.array([176,150,158.]); SHIRO=(206,218,236)
def P(a): return (np.asarray(a,float)*16).round().astype(np.int32)
def line(o,p,c,w): cv2.polylines(o,[P(p)],False,c,max(1,int(round(w))),cv2.LINE_AA,4)
def fill(o,p,c): cv2.fillPoly(o,[P(p)],c,cv2.LINE_AA,4)
mixc=lambda a,b,t:tuple(float(x) for x in np.array(a,float)*(1-t)+np.array(b,float)*t)
def petal(r,w,notch=.0,n=14):
    t=np.linspace(0,1,n); h=np.sin(np.pi*np.clip(t,0,1)**.8)**.75*w; y=t*r; L=np.c_[-h,y]; R=np.c_[h,y][::-1]; q=np.vstack([L,R]); q[np.abs(q[:,0])<w*.35,1]-=(q[np.abs(q[:,0])<w*.35,1]>r*.9)*r*notch; return q
def rot(q,a): c,s=np.cos(a),np.sin(a); return np.c_[q[:,0]*c-q[:,1]*s,q[:,0]*s+q[:,1]*c]
def hana(o,x,y,r,kind,rg): # kind 0 菊（重ね花びら）, 1 桜, 2 牡丹
    a0=rg.uniform(0,6.28); c=np.array([x,y]); lw=max(1.,r*.035)
    pal=[((52,44,176),(110,118,222)),((60,110,196),(140,190,238)),((150,160,214),(206,214,240)),((44,32,140),(84,84,204))][rg.choice(4,p=[.38,.24,.16,.22])]
    if kind==1:
        for i in range(5):
            q=rot(petal(r,r*.42,.16),a0+i*1.2566)+c; fill(o,q,pal[1]); fill(o,(q-c)*.72+c,mixc(pal[0],pal[1],.45)); cv2.polylines(o,[P(q)],True,KIN,max(1,int(lw)),cv2.LINE_AA,4)
            line(o,[c,rot(np.array([[0,r*.62]]),a0+i*1.2566)[0]+c],KIN2,lw*.8)
        cv2.circle(o,tuple(P(c)),int(r*.13*16),KIN2,-1,cv2.LINE_AA,4); return
    rings=[(1,14,.17),(.76,12,.17),(.52,9,.15),(.30,6,.12)] if kind==0 else [(1,8,.36),(.80,7,.32),(.58,6,.26),(.34,5,.18)]
    for j,(s,n,w) in enumerate(rings):
        for i in range(n):
            a=a0+(i+.5*(j%2))*6.2832/n+rg.normal()*.04; q=rot(petal(r*s*rg.uniform(.94,1.05),r*w,.10 if kind else 0),a)+c; t=j/3.; fill(o,q,mixc(pal[0],pal[1],.25+.55*t)); cv2.polylines(o,[P(q)],True,mixc(KIN,pal[0],.15),max(1,int(lw)),cv2.LINE_AA,4)
            if r>40: line(o,[rot(np.array([[0,r*s*.35]]),a)[0]+c,rot(np.array([[0,r*s*.82]]),a)[0]+c],mixc(pal[0],(20,14,60),.35),lw*.7)
    cv2.circle(o,tuple(P(c)),int(r*.11*16),KIN2,-1,cv2.LINE_AA,4)
def ha(o,x,y,r,a):
    q=rot(petal(r,r*.30),a)+[x,y]; fill(o,q,(52,72,70)); cv2.polylines(o,[P(q)],True,KIN,1,cv2.LINE_AA,4); line(o,[[x,y],rot(np.array([[0,r*.9]]),a)[0]+[x,y]],KIN,1)
def eda(o,p0,a,l,rg,w=5,d=0): # 金の枝
    n=14; p=[np.array(p0,float)]; 
    for i in range(n): a+=rg.normal()*.16; p.append(p[-1]+np.array([np.sin(a),-np.cos(a)])*l/n); 
    for i in range(n): line(o,[p[i],p[i+1]],mixc((48,76,112),KIN,.55),w*(1-.7*i/n))
    for i in (4,7,10): 
        s=rg.choice([-1,1])
        if d<2: eda(o,p[i],a+s*rg.uniform(.5,.95),l*.5,rg,w*.55,d+1)
        ha(o,*p[i],rg.uniform(26,40),np.pi-a+s*.9)
    return p
def chiri(o,x,y,r,rg,c=None): # 散る花びら
    q=rot(petal(r,r*.36,.2),rg.uniform(0,6.28))+[x,y]; fill(o,q,c or mixc((96,92,212),(196,200,240),rg.random())); cv2.polylines(o,[P(q)],True,KIN,1,cv2.LINE_AA,4)
def tsuki(o,x,y,r,rg):
    m=np.zeros(o.shape[:2],np.float32); cv2.circle(m,tuple(P((x,y))),int(r*16),1,-1,cv2.LINE_AA,4); yy,xx=np.mgrid[0:o.shape[0],0:o.shape[1]].astype(np.float32); g=np.exp(-np.maximum(np.hypot(xx-x,yy-y)-r,0)/(r*.30))*.28*(1-m); o+=(np.array([70,110,170.])*g[...,None]).astype(np.float32)
    s=np.clip(.5+(xx-x+yy-y)/(3.2*r),0,1)[...,None]; n=cv2.GaussianBlur(rg.normal(size=o.shape[:2]).astype(np.float32),(0,0),r*.10); n=(n/n.std()*9)[...,None]; t=np.array([150,206,240.])*(1-s)+np.array([92,150,208.])*s+n; o[:]=o*(1-m[...,None]*.93)+t*m[...,None]*.93; cv2.circle(o,tuple(P((x,y))),int(r*16),KIN2,3,cv2.LINE_AA,4)
def ji(H,W,y0,y1,rg,wrap=False): # 地の色。上は黒、下へ臙脂
    t=np.clip((np.arange(H)[:,None]-y0)/(y1-y0),0,1); t=t*t*(3-2*t); n=rg.normal(size=(H//16+2,W//16+2)).astype(np.float32); n=cv2.resize(cv2.GaussianBlur(n,(0,0),4,borderType=cv2.BORDER_WRAP if 0 else cv2.BORDER_REFLECT),(W,H),interpolation=cv2.INTER_CUBIC); n=n/n.std(); o=(KURO*(1-t[...,None])+ENJI*t[...,None])*(1+.07*n[...,None])
    return np.ascontiguousarray(o.astype(np.float32))
def kinsuna(o,n,rg,y0=0,y1=None):
    H,W=o.shape[:2]
    for _ in range(n): cv2.circle(o,(int(rg.uniform(0,W)),int(y0+(rg.random()**.6)*((y1 or H)-y0))),int(rg.choice([1,1,2,3])),KIN2 if rg.random()<.5 else KIN,-1,cv2.LINE_AA)
def suso(): # 裾。左右は後ろ中心でつながる。中央が前
    rg=np.random.default_rng(21); W,H=3768,2640; M=700; o=ji(H,W+2*M,500,2500,rg); cx=lambda th:M+(th/(2*np.pi)+.5)*W
    k=np.linspace(1,0,500)[None,:,None]; o[:,M+W-500:M+W]=o[:,M+W-500:M+W]*k+o[:,M-500:M]*(1-k); o[:,M+W:]=o[:,M:2*M] # 後ろ中心のつなぎ目をそろえる
    st=rg.bit_generator.state
    for d_ in(0,W): rg.bit_generator.state=st; tsuki(o,cx(-2.55)+d_,1180,300,rg) # 左後ろに、のぼる月
    flow=lambda th:2200-1150*np.exp(-((np.mod(th+2.35+np.pi,2*np.pi)-np.pi)/1.15)**2) # 花の群れの高さ。左後ろがいちばん高い
    for th in np.linspace(-np.pi,np.pi,15)[:-1]:
        eda(o,(cx(th)+rg.normal()*40,H+20),rg.normal()*.25+.25,(H-flow(th))*1.15,rg,9)
    kinsuna(o,1500,rg,300)
    L=[]
    for _ in range(4000):
        th=rg.uniform(-np.pi,np.pi); y=rg.uniform(flow(th)-260,H-60); d=np.clip((y-flow(th))/(H-flow(th)),0,1); r=(46+92*d)*rg.uniform(.65,1.15); x=cx(th)
        if d<=0 and rg.random()<.75: continue
        if all(np.hypot(min(abs(x-a),W-abs(x-a)),y-b)>(r+c)*(.78 if d>.45 else 1.15) for a,b,c,_ in L): L.append((x,y,r,0 if r<64 and rg.random()<.3 else 1 if r<72 else rg.choice([0,2])))
        if len(L)>120: break
    for x,y,r,k in sorted(L,key=lambda q:q[2]):
        sd=rg.integers(1<<30)
        for dx in(0,W,-W):
            if -M*.9<x+dx-M<W+M*.9: r2=np.random.default_rng(sd); [ha(o,x+dx+np.cos(a)*r*.7,y+np.sin(a)*r*.7,r*.75,a-np.pi/2) for a in r2.uniform(0,6.28,3)]; hana(o,x+dx,y,r,k,r2)
    for _ in range(150):
        th=rg.uniform(-np.pi,np.pi); y=flow(th)-rg.exponential(330)
        if y>60: chiri(o,cx(th),y,rg.uniform(16,30),rg)
    # つなぎ目：M のぶんを重ねる
    o=o[:,M:M+W].copy(); return o
def karakusa(o,x0,x1,rg,c): # 重ね（薄紫）の金の唐草
    H=o.shape[0]; xm=(x0+x1)/2; A=(x1-x0)*.30; y=np.linspace(0,H,400); line(o,np.c_[xm+A*np.sin(y/95.),y],c,3)
    for i,yy in enumerate(np.arange(40,H,95*np.pi/2)):
        s=1 if i%2 else -1; t=np.linspace(0,4.6,26); r=(x1-x0)*.20*(1-t/5.6); line(o,np.c_[xm-s*A*.35+s*r*np.cos(t),yy+r*np.sin(t)],c,3)
        q=rot(petal(26,9),t[3]+s)+[xm+s*A*.6,yy+40]; fill(o,q,c)
def sode(seed): # 袖。横は奥行き z（360〜700）、縦は y（230〜670）
    rg=np.random.default_rng(seed); W,H=340*Q,440*Q; o=ji(H,W,500,1900,rg); kinsuna(o,420,rg,500)
    eda(o,(W*.86,H),-.35,1250,rg,8); eda(o,(W*.4,H),.2,800,rg,7); L=[]
    for _ in range(3000):
        x=rg.uniform(60,W-60); y=rg.uniform(560,H-90); d=np.clip((y-(820-420*(x/W)))/900,-.3,1); r=(40+66*max(d,0))*rg.uniform(.7,1.15)
        if d<0 and rg.random()<.93: continue
        if all(np.hypot(x-a,y-b)>(r+c)*(.85 if d>.5 else 1.2) for a,b,c in L): L.append((x,y,r))
        if len(L)>34: break
    for x,y,r in sorted(L,key=lambda q:q[2]): [ha(o,x+np.cos(a)*r*.7,y+np.sin(a)*r*.7,r*.75,a-np.pi/2) for a in rg.uniform(0,6.28,2)]; hana(o,x,y,r,1 if r<58 else rg.choice([0,2]),rg)
    for _ in range(46): chiri(o,rg.uniform(0,W),rg.uniform(150,1100),rg.uniform(13,24),rg)
    return o
def senaka(): # 背中。x 380〜620、y 225〜560
    rg=np.random.default_rng(8); W,H=240*Q,335*Q; o=ji(H,W,9000,9999,rg); kinsuna(o,200,rg,150)
    for x,y,a,l in((60,H*.72,.35,560),(W-40,H*.62,-.5,420)): eda(o,(x,y),a,l,rg,6)
    for x,y,r,k in((110,420,62,2),(205,520,44,1),(60,300,38,1),(250,330,30,1),(W-95,470,54,0),(W-190,545,36,1),(W-60,340,34,1),(150,620,50,0),(W-130,650,46,2)): hana(o,x,y,r,k,rg)
    for _ in range(26): chiri(o,rg.uniform(60,W-60),rg.uniform(150,800),rg.uniform(11,18),rg)
    return o
def obi(): # 帯。一周。中央が前。赤い錦に、金の流水と桜。左右でちがう
    rg=np.random.default_rng(12); W,H=2640,160*Q; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); sh=.86+.14*np.cos(yy*.9)*np.cos(xx*.9); o=(np.array([38,24,96.])*(1+.25*np.sin(yy/H*np.pi))[...,None]*sh[...,None]).astype(np.float32); o=np.ascontiguousarray(o)
    for k in range(9): x=np.linspace(0,W,500); y=H*.60+np.sin(x/W*2*np.pi*2+.6)*H*.20+(k-4)*15+np.sin(x/W*2*np.pi*5+k*.35)*12; line(o,np.c_[x,y],mixc(KIN,(60,96,150),abs(k-4)/5),3 if k%2 else 5)
    for fx,fy,r,k in((.535,.63,74,2),(.475,.50,44,1),(.585,.48,40,1),(.50,.80,32,1),(.62,.74,50,0),(.40,.66,60,0),(.345,.50,38,1),(.70,.52,58,2),(.78,.70,42,1),(.27,.70,58,2),(.18,.52,44,1),(.09,.66,60,0),(.88,.56,56,0),(.97,.68,44,1)): hana(o,fx*W,fy*H,r,k,rg)
    t=np.clip(yy/Q,0,200); ag=(t<20)[...,None]; f_=.80+.20*np.sin(t*1.15+np.sin(xx/70.)*.9); o=np.where(ag,FUJI*.92*f_[...,None],o).astype(np.float32); o=np.ascontiguousarray(o)
    for y in(20,23,151,154): line(o,[[0,y*Q],[W,y*Q]],KIN,4)
    return o
def mae(): # 胸。ひだの影と、片がわに寄せた花
    rg=np.random.default_rng(15); W,H=240*Q,170*Q; o=ji(H,W,9000,9999,rg); yy,xx=np.mgrid[0:H,0:W].astype(np.float32); o*=(.90+.20*np.sin((xx*.8+yy*.9)/46.)*np.exp(-((yy-H*.62)/190)**2))[...,None]; o=np.ascontiguousarray(o); kinsuna(o,120,rg,80); eda(o,(W*.90,H),-.15,560,rg,6); eda(o,(W*.14,H),.1,300,rg,5)
    for x,y,r,k in((W*.80,470,58,2),(W*.70,585,46,0),(W*.90,350,44,0),(W*.66,455,30,1),(W*.93,560,38,1),(W*.86,262,26,1),(W*.17,560,44,1),(W*.27,625,36,0),(W*.11,440,26,1)): [ha(o,x+np.cos(a)*r*.7,y+np.sin(a)*r*.7,r*.75,a-np.pi/2) for a in rg.uniform(0,6.28,2)]; hana(o,x,y,r,k,rg)
    for _ in range(18): chiri(o,rg.uniform(0,W),rg.uniform(80,600),rg.uniform(10,16),rg)
    return o
def eri(): # 衿。赤に、金の小花
    rg=np.random.default_rng(6); W,H=2600,24*Q+4; o=np.ascontiguousarray((np.zeros((H,W,3),np.float32)+np.array([40,30,138.])).astype(np.float32)); line(o,np.c_[np.linspace(0,W,500),H/2+22*np.sin(np.linspace(0,W,500)/48.)],KIN,3)
    for i,x in enumerate(np.arange(40,W,75)): hana(o,x,H/2+(14 if i%2 else -14)+rg.normal()*4,rg.uniform(22,33),[1,0,1,2][i%4],rg); ha(o,x+36,H/2,22,rg.uniform(0,6.28))
    return o
FN=dict(mae=mae,eri=eri,suso=suso,sodeL=lambda:sode(31),sodeR=lambda:sode(47),senaka=senaka,obi=obi)
def yomu():
    return {k:np.load(HERE+f'gara5_{k}.npy').astype(np.float32) for k in FN}
def smp(a,x,y,wrap=False):
    xy=np.stack([x,y],1).astype(np.float32)-.5; return np.concatenate([cv2.remap(a,xy[j:j+30000,:1],xy[j:j+30000,1:],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3) for j in range(0,len(xy),30000)])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
SKIN=np.array([138,160,210.])
HANE=dict(obi1=[(500,452),(522,424),(552,396),(590,376),(624,372),(640,384),(638,408),(622,434),(598,452),(560,464),(524,466)],obi3=[(502,462),(540,464),(576,474),(602,492),(612,516),(604,538),(582,548),(556,540),(530,514),(510,486)])
HANE={k:[(500+(a-500)*1.20,458+(b-458)*1.18) for a,b in v] for k,v in HANE.items()}
HANE['obi2']=[(1000-a,b) for a,b in HANE['obi1']]; HANE['obi4']=[(1000-a,b) for a,b in HANE['obi3']]
def marume(p,n=12): # かどを丸めた羽の形
    p=np.array(p,float); 
    for _ in range(3): q=np.roll(p,-1,0); p=np.stack([p*.75+q*.25,p*.25+q*.75],1).reshape(-1,2)
    return p
def hane_d(n,x,y): # 羽のふちまでの長さ
    m=np.zeros((1400,1600),np.uint8); cv2.fillPoly(m,[((marume(HANE[n])-[300,300])*4).astype(np.int32)],1); d=cv2.distanceTransform(m,cv2.DIST_L2,5)/4; return cv2.remap(d,((x-300)*4).astype(np.float32)[:,None],((y-300)*4).astype(np.float32)[:,None],1)[:,0] if len(x)<30000 else np.concatenate([hane_d(n,x[i:i+29000],y[i:i+29000]) for i in range(0,len(x),29000)])
CHO=dict(obi1=((500,455),(604,392),46),obi2=((500,455),(396,392),46),obi3=((500,462),(584,530),36),obi4=((500,462),(416,530),36),obi5=((508,480),(530,742),21),obi6=((492,480),(462,700),20))
def nuru(n,x,y,z,N,col,c): # x,y,z は図の単位（z は小さいほど前）
    G=nuru.G=getattr(nuru,'G',None) or yomu(); cz=c['cz']
    if n=='skirt':
        th=np.arctan2(x-502,520-z); g=G['suso']; o=smp(g,(th/(2*np.pi)+.5)*g.shape[1],(y-540)*Q); s=th*150
        e=52+(y-540)*.030; L,R=e-44-(y-540)*.03,e; k=(s>L)&(s<R); kk=np.zeros((2640,200,3),np.float32)+(FUJI*.74).astype(np.float32); [karakusa(kk,10+d_,190+d_,np.random.default_rng(2),(70,120,168)) for d_ in(0,2,4)]; p=smp(kk,(s-L)/(R-L)*200,(y-540)*Q); o=np.where(k[:,None],p*(.86+.14*ss(L,L+9,s))[:,None],o)
        for a,b,cc in((R,R+9,(40,30,134)),(R+9,R+10.6,KIN),(R-1.4,R,KIN),(L-1.4,L,KIN),(L-9,L-1.4,(40,30,134)),(L-10.4,L-9,KIN)): o[(s>=a)&(s<b)]=cc
        t=y>1183; o[t]=(46,34,140); t=(y>1179.6)&(y<=1183); o[t]=KIN; d=np.clip((y-1183)/12,0,1)[:,None]; o=np.where(t[:,None],o,o*(1-.25*d)); o[N[:,1]<-.6]=(24,16,52); return o
    if n in('armL','armR'):
        g=G['sode'+n[-1]]; R_=c['parts'][n]['R']; T_=np.array(R_,float); sg=1 if n=='armL' else -1; xm=np.interp(y,T_[:,0],(T_[:,1]+T_[:,2])/2); hw=np.interp(y,T_[:,0],(T_[:,2]-T_[:,1])/2); zm=np.interp(y,T_[:,0],(T_[:,3]+T_[:,4])/2); e_=np.clip(hw-sg*(x-xm),0,2*hw); w_=ss(-26,26,z-zm)[:,None]; w_=np.where((e_>hw)[:,None],w_,(z>zm)[:,None]*1.); o=smp(g,(z-e_-360)*Q,(y-230)*Q)*(1-w_)+smp(g,(z+e_-360)*Q,(y-230)*Q)*w_; R_=R_[-1]; r_=np.hypot((x-(R_[1]+R_[2])/2)/((R_[2]-R_[1])/2),(z-(R_[3]+R_[4])/2)/((R_[4]-R_[3])/2)); ye=R_[0]
        o[(y>ye-15)]=(44,32,138); o[(y>ye-17.4)&(y<=ye-15)]=KIN; o[(y>ye-30)&(y<=ye-28)]=KIN
        k=(N[:,1]<-.45)&(y>ye-20); d=ss(.86,.40,r_)[:,None]; q=FUJI*.95*(1-d)+np.array([46,30,50.])*d; q[r_>.93]=(44,32,138); o[k]=q[k]; return o
    if n=='core':
        o=col.copy(); th=np.arctan2(x-500,518-z); b=smp(G['senaka'],(x-380)*Q,(y-225)*Q)
        yt=233+17*((x-500)/95)**2; of=y-yt; e=(of<21)&(of>=-6); b=np.where(e[:,None],np.array([48,36,140.]),b); b[np.abs(of-21)<1.3]=KIN; b[np.abs(of-3)<.9]=KIN # えり
        rr=np.hypot(x-500,y-281); r2=np.hypot(x-504.5,y-278.5); m=(rr<11)&(r2>9); b[m]=KIN2 # 背の紋：三日月
        w=ss(.10,-.25,N[:,2]); side=ss(.45,.75,np.abs(N[:,0]))*ss(262,278,y); w=np.maximum(w,side*(z>470))[:,None]; o=o*(1-w)+b*w
        f_=N[:,2]>.02; q=smp(G['mae'],(x-380)*Q,(y-225)*Q); lo=np.interp(y,[228,322,392],[541,500,458]); lu=np.interp(y,[228,322,392],[463,500,545]); dA=(x-lo)*.86; dB=(lu-x)*.86; dd=np.where(dA>=0,dA,dB); hada=dd<0; er=smp(G['eri'],np.where(dA>=0,0,700)+y*4.6,np.clip(dd-9,0,24)*Q); q=np.where(((dd>=9)&(dd<33))[:,None],er,q) # 左が上に重なる衿
        fl=.86+.14*ss(0,6,dd); q=np.where((dd<6)[:,None],np.array([222,222,232.])*fl[:,None],q); q=np.where(((dd>=6)&(dd<9))[:,None],KURO*.8,q); q[(np.abs(dd-9.6)<.8)|(np.abs(dd-32.6)<.9)]=KIN; kg=(dA>=0)|(y>322); q*=np.where((dA<0)&(y>300),.72+.28*ss(0,-14,dA),1.)[:,None]
        q=np.where(hada[:,None],SKIN*(.84+.16*ss(0,-7,dd))[:,None],q); wf=(ss(.02,.22,N[:,2])*(y<391))[:,None]; o=o*(1-wf)+q*wf
        k=ss(388,391,y)[:,None]; g=G['obi']; o=o*(1-k)+smp(g,(th/(2*np.pi)+.5)*g.shape[1],(y-390)*Q)*k; o[y>547]=KURO
        sk=(N[:,2]>-.1)&(y<330)&(o[:,2]>o[:,0]+26)&(o[:,2]>128)&(np.abs(x-502)<40*(330-y)/90+2); o[sk]=o[sk] if 1 else SKIN*(.94+.06*np.clip(o[sk].mean(1,keepdims=True)/150,0,1.2)); return o
    if n in('neck','head'):
        k=(ss(208,219,y) if n=='head' else np.ones(len(y)))[:,None]; return col*(1-k)+SKIN*(.90+.10*ss(214,236,y))[:,None]*k
    if n in HANE: # 蝶の羽。ふちは薄紫と金、脈は結び目から広がる
        D=hane_d(n,x,y); dx=(x-500)*(1 if n in('obi1','obi3') else -1); dy=y-458; r=np.hypot(dx,dy); a=np.arctan2(dy,dx); up=n in('obi1','obi2'); t=np.clip(r/(178 if up else 152),0,1.1); pl=.80+.20*np.cos(a*(17 if up else 15)); o=(np.array([38,26,112.])*(1-t)[:,None]+np.array([66,40,176.])*t[:,None])*pl[:,None]
        ed=(D<9)&(r>34); o[ed]=(FUJI*.92*(.84+.16*np.cos(a*60))[:,None])[ed]; o[(D>=9)&(D<10.8)&(r>34)]=KIN; o[(D<1.8)]=KIN
        cx_,cy_,R=(126,-56,17) if up else (92,60,12); h=(np.hypot(dx-cx_,dy-cy_)<R)&(np.hypot(dx-cx_+R*.45,dy-cy_+R*.25)>R*.86); o[h]=KIN2
        for q_ in((72,-24,3.6),(90,-52,2.6),(101,-16,3.)) if up else ((60,26,3.),(56,46,2.3)): o[np.hypot(dx-q_[0],dy-q_[1])<q_[2]]=KIN2
        o*=(.60+.40*ss(8,44,r))[:,None]; return o
    if n in CHO:
        (ax,ay),(bx,by),w=CHO[n]; d=np.array([bx-ax,by-ay],float); l=np.hypot(*d); d/=l; t=((x-ax)*d[0]+(y-ay)*d[1])/(l+w*.75); v=(-(x-ax)*d[1]+(y-ay)*d[0])/w; tare=n in('obi5','obi6')
        a=v/np.maximum(.25+.75*t,.2) if not tare else v; pl=.80+.20*np.cos(a*(9 if not tare else 5)); o=(np.array([42,28,122.])*(1-ss(.35,1.,t))[:,None]+np.array([70,44,168.])*ss(.35,1.,t)[:,None])*pl[:,None]
        ed=np.maximum(ss(.80,.82,t),ss(.80,.84,np.abs(v))*ss(.3,.5,t)) if not tare else ss(.90,.91,t); o=o*(1-ed[:,None])+FUJI*.95*ed[:,None]*pl[:,None]
        for q in((.79,.805),(.93,.945)) if not tare else ((.885,.90),(.84,.85)): o[(t>q[0])&(t<q[1])]=KIN
        if not tare: # 羽の紋：三日月と桜
            cx_,cy_=ax+d[0]*l*.66,ay+d[1]*l*.66; r=w*.34; h=np.hypot(x-cx_,y-cy_)<r; h&=np.hypot(x-cx_-r*.42*np.sign(d[0]),y-cy_+r*.28)>r*.84; o[h]=KIN2
        o*=(.72+.28*ss(0,.25,t))[:,None]; return o
    if n=='obi': # 結び目
        o=np.zeros((len(x),3))+np.array([44,30,126.]); o*=(.82+.18*np.cos((x-500)*.55))[:,None]; o[np.abs(y-(452))<1.6]=KIN; o[np.abs(y-(474))<1.6]=KIN; return o
    return col
if __name__=='__main__':
    for k,f in FN.items(): a=f().clip(0,255).astype(np.uint8); np.save(HERE+f'gara5_{k}.npy',a); print(k,a.shape)
    g=yomu(); r=lambda a,h:cv2.resize(a.astype(np.uint8),(int(a.shape[1]*h/a.shape[0]),h),interpolation=cv2.INTER_AREA); q=np.hstack([r(g['suso'],1000),r(g['sodeL'],1000)]); q2=np.hstack([r(g['obi'],400),r(g['senaka'],400)]); W=max(q.shape[1],q2.shape[1]); cv2.imwrite(HERE+'../ev/x6.jpg',np.vstack([np.pad(a,((0,0),(0,W-a.shape[1]),(0,0))) for a in(q,q2)]))
