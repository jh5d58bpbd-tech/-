"""曲・歌・台詞・効果音と、映像用のタイムラインを作る。使い方: audio.py 話数 singの場所 出力先"""
import sys,os,re,json,subprocess,numpy as np,pyopenjtalk as oj
from scipy.signal import butter,sosfilt,fftconvolve
EP=int(sys.argv[1]);SING=sys.argv[2];OUT=sys.argv[3];SR=48000;FR=240
VOICE=os.path.join(os.path.dirname(oj.__file__),'htsvoice','mei_normal.htsvoice')
rng=np.random.default_rng(EP)
VV=EP>=4                              # 第1話からは声を VOICEVOX で作る（voice.py）
if VV:sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import voice
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s):return NN[s[0]]+(s[1:].count('#'))-(s.count('b'))+12*(int(s[-1])+1)
hz=lambda m:440*2**((m-69)/12)
def hts(lab,f0,flag,alpha,ht=0,speed=1.):
    o=f'{OUT}/t{EP}.raw'
    s=f'{len(lab)} {flag} {alpha} {ht} {speed}\n'+'\n'.join(lab)+'\n'+'\n'.join(f'{a} {b}' for a,b in f0)+'\n'
    r=subprocess.run([SING,VOICE,o],input=s,capture_output=True,text=True,check=True)
    return np.fromfile(o)/32768.,[int(x)*FR/SR for x in r.stdout.split()]
ph=lambda l:re.search(r'-(.+?)\+',l)[1]
VOW='aiueoN'
def mouth(p):return 'o' if p in('a','e','o') else 'h' if p in('i','u') else 'c'
# ---- 台詞
def speak(t,alpha=.52,ht=2.5,speed=.92,who=None):
    if VV:
        x,R,rate,rg,k=voice.talk(t,who);TL.setdefault('lines',[]).append(dict(who=who,text=voice.clean(t),mood=voice.mood(t),pat=k,rate=round(rate,2),range=round(rg,2)))
        return trim(x),[(round(a,3),mouth(p.lower() if p in 'AIUEO' else p) if p not in('pau','cl') else 'c') for a,p in R]
    L=oj.extract_fullcontext(t);P=[ph(l) for l in L];f=[(0,0)]*len(L)
    if t[-1] in '？?':
        k=[i for i,p in enumerate(P) if p in 'aiueoAIUEON'][-1];f[k]=(330,470)
    x,e=hts(L,f,0,alpha,ht,speed);s=[0]+e[:-1]
    m=[(round(a,3),mouth(p) if p not in('sil','pau','cl') else 'c') for a,p in zip(s,P)]
    if EP>=4:                          # 前後の無音を詰める
        a,b=max(0,e[0]-.03),min(len(x)/SR,s[-1]+.07);x=x[int(a*SR):int(b*SR)];m=[(round(max(0,u-a),3),q) for u,q in m if u<b]
    return trim(x),m
def trim(x):
    n=int(.02*SR);x=x.copy();x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);return x
def bark(kind='wan'):
    if VV:return trim(voice.cry(kind))
    if kind=='wan':L=oj.extract_fullcontext('ワン');P=[ph(l) for l in L];f={'w':(420,520),'a':(640,560),'N':(480,330)};T={'sil':.04,'w':.05,'a':.13,'N':.09}
    elif kind=='kuu':L=oj.extract_fullcontext('クゥン');P=[ph(l) for l in L];f={'k':(500,500),'u':(560,480),'N':(460,330)};T={'sil':.04,'k':.05,'u':.3,'N':.45}
    else:L=oj.extract_fullcontext('ニャア');P=[ph(l) for l in L];f={'ny':(480,560),'a':(640,430)};T={'sil':.04,'ny':.1,'a':.24}
    P=[p.lower() if p in 'UIA' else p for p in P];t=0;LL=[]
    for l,p in zip(L,P):
        d=T.get(p,.1);LL.append(f'{int(t*1e7)} {int((t+d)*1e7)} {l}');t+=d
    x,_=hts(LL,[f.get(p,(0,0)) for p in P],1,.44 if kind!='nya' else .47)
    return trim(x)
def level(x,r):
    """音量をそろえ、合成音がまれに出す突発的な大音量を抑える"""
    k=240;m=len(x)//k;e=np.abs(x[:m*k]).reshape(m,k);rm=np.sqrt((e**2).mean(1));ref=np.median(rm[rm>.1*np.median(rm[rm>1e-4])])
    pk=np.maximum.reduce([np.roll(e.max(1),i) for i in(-2,-1,0,1,2)]);g=np.minimum(1,4.2*ref/np.maximum(pk,1e-9))
    x=x*np.interp(np.arange(len(x)),np.arange(m)*k+k/2,g);return x/np.sqrt(np.mean(x[np.abs(x)>.1*ref]**2))*r
# ---- 歌
def moras(k):return re.findall(r'.[ァィゥェォャュョ]?',k)
def sing(k,notes,beat,vib=.00028,who=None):
    """k=カタカナ, notes=[(音名,拍)]。戻り: 波形, 先頭のずれ, 口, 1文字ごとの開始"""
    k=k.replace(' ','');M=moras(k);assert len(M)==len(notes),(k,len(M),len(notes))
    if VV:
        xs,lead,R,on=voice.song(M,notes,beat,midi,who or ('sui',));xs=[level(x,.15) for x in xs];n=max(map(len,xs));x=sum(np.pad(x,(0,n-len(x)))*(1. if i==0 else .42) for i,x in enumerate(xs))
        return trim(x),lead,[(round(a-lead,3),mouth(p.lower() if p in 'AIUEO' else p) if p not in('pau','cl') else 'c') for a,p in R],[round(o-lead,3) for o in on]
    L=[l for l in oj.extract_fullcontext(k) if ph(l)!='pau'];P=[ph(l) for l in L]
    P=[p.lower() if p in('A','I','U','E','O') else p for p in P]
    L=[re.sub(r'-(.+?)\+',f'-{p}+',l,count=1) for l,p in zip(L,P)]
    G=[];c=[]
    for i in range(1,len(P)-1):
        c.append(i)
        if P[i] in VOW+'cl' and P[i] not in('c','l'):G.append(c);c=[]
    assert len(G)==len(M) and not c,(k,P,len(G),len(M))
    lead=.35;t=lead;on=[]
    for _,b in notes:on.append(t);t+=b*beat
    end=t-min(.12,.18*beat)
    cl=lambda p:.095 if p in('s','sh','ts','ch','h','f','hy') else .07 if p in('k','t','p','ky','py') else .055
    E=[0]*len(P);F=[(0,0)]*len(P);S=[0]*len(P);cur=0
    for gi,g in enumerate(G):
        f=hz(midi(notes[gi][0]));con=sum(cl(P[i]) for i in g[:-1]);S[g[0]]=on[gi]-con;tt=on[gi]-con
        E[g[0]-1]=tt
        for i in g[:-1]:tt+=cl(P[i]);E[i]=tt;F[i]=(f*.985,f)
        F[g[-1]]=(f,f)
    E[G[-1][-1]]=end;E[-1]=end+.35;S=[0]+E[:-1]
    LL=[f'{round(a*200)*50000} {round(b*200)*50000} {l}' for a,b,l in zip(S,E,L)]
    x,_=hts(LL,F,1,.52)
    # 長い音にビブラート（ごく浅い時間ゆらぎ）
    n=len(x);tt=np.arange(n)/SR;dep=np.zeros(n)
    for (nt,b),o in zip(notes,on):
        d=b*beat
        if d>.7:
            a,b2=int((o+.35)*SR),int((o+d-.1)*SR);dep[a:b2]=np.hanning(max(1,b2-a))**.5
    x=np.interp(tt+dep*vib*np.sin(2*np.pi*5.4*tt),tt,x)
    return trim(x),lead,[(round(s-lead,3),mouth(p) if p not in('sil','cl') else 'c') for s,p in zip(S,P)],[round(o-lead,3) for o in on]
# ---- 楽器
def env(n,a,d):t=np.arange(n)/SR;return np.minimum(t/a,1)*np.exp(-t/d)
def inst(kind,m,d,v=1.):
    f=hz(m);n=int(SR*(d+.6));t=np.arange(n)/SR;s=lambda k:np.sin(2*np.pi*f*k*t)
    if kind=='mar':x=(s(1)+.35*s(4)*np.exp(-t*18)+.12*s(9.2)*np.exp(-t*40))*env(n,.003,.28)
    elif kind=='glo':x=(s(1)+.4*s(2.76)*np.exp(-t*7)+.2*s(5.4)*np.exp(-t*15))*env(n,.002,.7)*.7
    elif kind=='uke':
        x=sum(s(k)*np.exp(-t*(2.5+k*1.6))/k**1.25*np.sin(np.pi*k*.21) for k in range(1,11))*np.minimum(t/.002,1)*1.1
    elif kind=='bas':x=(s(1)+.35*s(2)+.12*s(3))*np.minimum(t/.008,1)*np.where(t<d*.85,np.exp(-t*1.5),np.exp(-d*.85*1.5)*np.exp(-(t-d*.85)*25))
    elif kind=='pad':
        x=sum(np.sin(2*np.pi*f*q*t+i)+.3*np.sin(4*np.pi*f*q*t) for i,q in enumerate((.997,1.,1.003)))/3
        x*=np.minimum(t/.35,1)*np.minimum(np.maximum((d+.5-t)/.5,0),1)
    elif kind=='mbx':x=(s(1)+.25*s(3)*np.exp(-t*9)+.1*s(6.1)*np.exp(-t*20))*env(n,.002,1.1)*.8
    return x*v
def noise(d,lo,hi,dec):
    n=int(SR*d);x=rng.normal(size=n);x=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x);return x*np.exp(-np.arange(n)/SR/dec)
def kick():t=np.arange(int(.22*SR))/SR;return np.sin(2*np.pi*(52*t+5.5*(1-np.exp(-t*32))))*np.exp(-t*17)
def sfx(k):
    t=np.arange(int(1.2*SR))/SR
    if k=='pop':return (np.sin(2*np.pi*(500*t+900*t*t*4))*np.exp(-t*38))[:int(.2*SR)]*.55
    if k=='star':
        x=np.zeros(int(1.6*SR))
        for i,m in enumerate((84,88,91,96)):
            y=inst('glo',m,.5,.3);a=int(i*.07*SR);x[a:a+len(y)]+=y[:len(x)-a]
        return x
    if k=='water':
        n=int(2.6*SR);x=sosfilt(butter(2,[700,5200],'band',fs=SR,output='sos'),rng.normal(size=n))
        w=np.interp(np.arange(n),np.linspace(0,n,60),rng.uniform(.6,1,60));return x*w*np.minimum(1,np.arange(n)/6000)*np.minimum(1,(n-np.arange(n))/20000)*.13
    if k=='bub':
        x=np.zeros(int(1.6*SR))
        for i in range(12):
            f=rng.uniform(350,900);tt=np.arange(int(.09*SR))/SR;y=np.sin(2*np.pi*(f*tt+f*5*tt*tt))*np.sin(np.pi*tt/.09)*.22;a=int(rng.uniform(0,1.4)*SR);x[a:a+len(y)]+=y
        return x
    if k=='ok':
        x=np.zeros(int(1.4*SR))
        for i,m in enumerate((79,84)):
            y=inst('mbx',m,.4,.5);a=int(i*.13*SR);x[a:a+len(y)]+=y[:len(x)-a]
        return x
LEN=SR*(430 if EP>9 else 215)
HALL=rng.normal(size=int(2.4*SR))*np.exp(-np.arange(int(2.4*SR))/SR/.6);HALL=sosfilt(butter(2,[250,5000],'band',fs=SR,output='sos'),HALL);HALL/=np.sqrt((HALL**2).sum())
V=np.zeros((LEN,2));B=np.zeros((LEN,2));X=np.zeros((LEN,2))
def put(bus,x,t,g=1.,pan=0.):
    a=int(t*SR)
    if a<0:x=x[-a:];a=0
    x=x[:LEN-a];bus[a:a+len(x),0]+=x*g*np.cos((pan+1)*np.pi/4)*1.41;bus[a:a+len(x),1]+=x*g*np.sin((pan+1)*np.pi/4)*1.41
TL={'subs':[],'mouth':[],'cues':{},'bark':[],'sections':[],'beats':[]}
CH={'C':(48,(60,64,67)),'F':(41,(60,65,69)),'G':(43,(59,62,67)),'Am':(45,(60,64,69)),'Dm':(50,(62,65,69)),'Em':(52,(59,64,67)),'D':(50,(62,66,69))}
def band(t,beat,bars,style='pop',bpb=4,v=1.):
    for i,c in enumerate(bars):
        b,tr=CH[c];t0=t+i*bpb*beat
        for k in range(bpb):TL['beats'].append(round(t0+k*beat,3))
        if style=='pop':
            put(B,inst('bas',b,beat*1.4),t0,.30*v);put(B,inst('bas',b+7,beat*.9),t0+2*beat,.24*v)
            for k in range(8):
                if k in(0,2,3,5,6):
                    for q,m in enumerate(tr):put(B,inst('uke',m,beat*.6),t0+k*beat/2+q*.011,.10*v*(1.15 if k%4==0 else .85),-.35)
            for k in range(4):
                if k%2==0:put(B,kick(),t0+k*beat,.34*v)
                else:put(B,noise(.16,900,5000,.035),t0+k*beat,.13*v,.15)
            for k in range(8):put(B,noise(.06,6000,14000,.014),t0+k*beat/2+(k%2)*.02,.07*v*(1 if k%2 else .6),.4)
        elif style=='soft':            # お話の後ろの伴奏
            put(B,inst('bas',b,beat*3),t0,.13*v)
            for k,q in enumerate((0,1,2,1)):put(B,inst('mar',tr[q]+12,beat),t0+k*beat,.085*v,(-.4,.1,.4,0)[k])
            for m in tr:put(B,inst('pad',m,bpb*beat),t0,.022*v)
        elif style=='sneak':           # そーっと
            for k,q in enumerate((0,None,7,None)):
                if q is not None:put(B,inst('uke',b+q,beat*.3)*np.exp(-np.arange(int(SR*(beat*.3+.6)))/SR*9),t0+k*beat,.30*v)
            for k in range(4):
                if k%2:put(B,inst('mar',tr[k//2]+12,.3),t0+k*beat,.10*v,.3);put(B,noise(.05,3000,9000,.012),t0+k*beat+beat/2,.05*v,-.3)
        elif style=='lull':
            put(B,inst('bas',b,beat*2.6),t0,.13*v)
            for k,q in enumerate((0,2,1)):put(B,inst('mbx',tr[q]+12,beat*1.5),t0+k*beat,.10*v,(-.35,.3,0)[k])
            for m in tr:put(B,inst('pad',m,bpb*beat),t0,.035*v)
        elif style=='grace':           # 賛美歌ふう。後半ほど大きく
            g=v*(.45+.75*i/max(1,len(bars)-1))
            for m in (b-12,b):put(B,inst('bas',m,beat*2.8),t0,.13*g)
            for k,q in enumerate((0,1,2,1,2,1)):put(B,inst('uke' if k%2 else 'mbx',tr[q]+12,beat*1.5),t0+k*beat/2,.09*g,(-.5,0,.5,.2,-.2,0)[k])
            for m in tr+tuple(x+12 for x in tr):put(B,inst('pad',m,3*beat),t0,.05*g)
            if i>=len(bars)//2:put(B,kick(),t0,.32*g);put(B,noise(1.2,3000,12000,.35),t0,.05*g,.3)
            if i>=4:                   # 合唱「アー」
                for m,pan in zip(tr,(-.7,0,.7)):
                    x,ld,_,_=sing('ア',[(NAME(m),2.9)],beat);x=x*np.minimum(1,np.arange(len(x))/SR/.7)
                    for dt in (0,.017):put(X,x/np.abs(x).max(),t0-ld+dt,.10*g,pan)
    return t+len(bars)*bpb*beat
NAME=lambda m:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][m%12]+str(m//12-1)
def line(show,phr,t,beat,cue=None,harm=False,vib=.00028,vol=1.,wet=0.,who=None):
    """phr=[(カタカナ,"音名:拍 ...")] 空の歌詞は休み"""
    t0=t;ons=[]
    for k,ns in phr:
        N=[(a.split(':')[0],float(a.split(':')[1])) for a in ns.split()];d=sum(b for _,b in N)*beat
        if k:
            x,lead,mo,on=sing(k,N,beat,vib,who);x=level(x,.15*vol)
            if wet:put(X,fftconvolve(x,HALL)[:len(x)+SR*2],t-lead,wet)
            put(V,x,t-lead,1.);put(V,x,t-lead+.013,.22,-.8);put(V,x,t-lead+.021,.22,.8)
            TL['mouth']+=[(round(t+a,3),m) for a,m in mo];ons+=[round(t+o,3) for o in on]
            if harm:
                H=[(None,b) for _,b in N];tt=t
                for a,b in N:put(B,inst('glo',midi(a)+12,b*beat),tt,.07,.3);tt+=b*beat
        t+=d
    TL['subs'].append(dict(a=round(t0-.08,3),b=round(t-.05,3),t=show,on=ons,song=1))
    if cue:TL['cues'][cue]=round(t0,3)
    return t
def say(show,text,t,cue=None,gap=.55,**kw):
    x,m=speak(text,**kw);x=level(x,.15);d=len(x)/SR
    put(V,x,t,1.05);TL['mouth']+=[(round(t+a,3),q) for a,q in m]+[(round(t+d,3),'c')]
    TL['subs'].append(dict(a=round(t,3),b=round(t+d+gap-.1,3),t=show))
    if cue:TL['cues'][cue]=round(t,3)
    return t+d+gap
def bibi(t,kind='wan',n=1,show=None,gap=.5):
    x=bark(kind);x=x/np.abs(x).max()*(.5 if kind=='wan' else .33)
    for i in range(n):put(V,x,t+i*.42,.9,.25 if kind!='nya' else -.25);TL['bark'].append([round(t+i*.42,3),kind])
    d=len(x)/SR+(n-1)*.42
    if show:TL['subs'].append(dict(a=round(t,3),b=round(t+d+gap,3),t=show,who='neko' if kind=='nya' else 'bibi'))
    return t+d+gap
def fx(k,t,g=1.):put(X,sfx(k),t,g)
def sec(n,t):TL['sections'].append([n,round(t,3)])
def bed(a,b,prog,beat,style='soft',bpb=4,v=1.):
    n=int((b-a)/(bpb*beat));band(a,beat,[prog[i%len(prog)] for i in range(n)],style,bpb,v)
def cue(n,t):TL['cues'][n]=round(t,3)
import importlib.util
sp=importlib.util.spec_from_file_location('ep',os.path.join(os.path.dirname(os.path.abspath(__file__)),'episodes.py'));m=importlib.util.module_from_spec(sp)
m.__dict__.update({k:v for k,v in globals().items() if not k.startswith('__')});sp.loader.exec_module(m)
END=getattr(m,f'ep{EP}')();TL['end']=round(END,3)
# ---- 仕上げ
n=int(END*SR);ir=rng.normal(size=(int(1.3*SR),2))*np.exp(-np.arange(int(1.3*SR))/SR/.32)[:,None];ir=sosfilt(butter(2,[300,6000],'band',fs=SR,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
V=sosfilt(butter(2,110,'high',fs=SR,output='sos'),V[:n],axis=0);V+=sosfilt(butter(1,[2500,7000],'band',fs=SR,output='sos'),V,axis=0)*(.08 if VV else .25)
w=lambda b,g:np.stack([fftconvolve(b[:,c],ir[:,c])[:n]*g for c in(0,1)],1)
if VV:                                 # 声が出ている間は、音楽と効果音を下げる
    e=np.abs(V).max(1);h=int(.02*SR);lv=np.sqrt(np.array([np.mean(e[i:i+h]**2) for i in range(0,n,h)]));a=(lv>.02).astype(float);a=np.convolve(np.pad(a,(9,9),'edge'),np.ones(19)/19,'valid');a=np.minimum(1,a*2)
    g=1-.5*np.interp(np.arange(n),np.arange(len(a))*h+h/2,a);B[:n]*=g[:,None];X[:n]*=g[:,None]
    act=lv>.02;bb=np.sqrt(np.array([np.mean((B[i:i+h]*.85+X[i:i+h]*.6)**2) for i in range(0,n,h)]));TL['snr']=round(float(20*np.log10(np.sqrt(np.mean(lv[act]**2))/max(1e-9,np.sqrt(np.mean(bb[act]**2))))),1)
mix=V+B[:n]*.85+X[:n]*.6+w(V,.07 if VV else .13)+w(B[:n]*.85+X[:n]*.6,.16)
f=int(1.5*SR);mix[-f:]*=np.linspace(1,0,f)[:,None]
r=np.abs(mix).max(1);print('最大音量の位置',round(r.argmax()/SR,2),'秒',round(r.max(),2))
bl=np.sqrt(np.mean(mix[:n//SR*SR].reshape(-1,SR,2)**2,axis=(1,2)));bl=bl[bl>.1*bl.max()];mix=np.tanh(mix*((.13 if EP==3 else .17)/np.sqrt(np.mean(bl**2))))*.80
import soundfile as sf;sf.write(f'{OUT}/ep{EP}.wav',mix,SR)
TL['mouth'].sort();TL['title']=m.TITLES[EP];json.dump(TL,open(f'{OUT}/ep{EP}.json','w'),ensure_ascii=False)
print(EP,'END',round(END,2),'声と音楽の差dB',TL.get('snr'),TL['sections'],TL['cues'])
