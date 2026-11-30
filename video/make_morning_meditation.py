# 朝の瞑想（開運）試作：縦1080x1920・30秒・音つき
import numpy as np, subprocess, sys, wave, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FONT_DIR=sys.argv[1]; OUT=sys.argv[2]; TMP=os.path.dirname(OUT)
W,H,FPS,DUR=1080,1920,30,30.0
N=int(FPS*DUR)
def font(w,size): return ImageFont.truetype(f"{FONT_DIR}/{w}/NotoSerifJP_{w}.ttf",size)
def ease(x): x=np.clip(x,0,1); return x*x*(3-2*x)
def fade(t,a,b,c,d): return float(ease((t-a)/(b-a))*(1-ease((t-c)/(d-c))))
# ---- 呼吸の設計：吸う4秒・止める1秒・吐く5秒 ×2回（4〜24秒）
B0,CY=4.0,10.0
def breath(t):
    if t<B0: return 0.0,None
    u=t-B0
    if u>=2*CY: return 0.0,None
    k=u%CY
    if k<4: return float(ease(k/4)),'吸って'
    if k<5: return 1.0,'とめて'
    return float(1-ease((k-5)/5)),'吐いて'
# ---- 背景：夜明けのグラデーション（時間とともに明るく）
y=np.linspace(0,1,H)[:,None]
night=[np.array(c)/255 for c in [(14,16,38),(42,36,74),(96,62,96)]]
dawn =[np.array(c)/255 for c in [(38,44,86),(150,104,140),(244,170,128)]]
def grad(stops):
    a,b,c=stops
    m=np.where(y<0.55,0,1).astype(np.float32)
    t1=np.clip(y/0.55,0,1); t2=np.clip((y-0.55)/0.45,0,1)
    return (1-m)[...,None]*(a+(b-a)*t1[...,None])+m[...,None]*(b+(c-b)*t2[...,None])
G0,G1=grad(night),grad(dawn)
G0=np.broadcast_to(G0,(H,1,3)); G1=np.broadcast_to(G1,(H,1,3))
# ---- 山の稜線（3層、墨の濃淡のように）
xs=np.arange(W)
rng=np.random.default_rng(3)
def ridge(base,amp,seed):
    r=np.random.default_rng(seed); s=np.zeros(W)
    for f,a in [(1,1),(2.3,.5),(5.1,.22),(11,.08)]:
        s+=a*np.sin(2*np.pi*f*xs/W+r.random()*6.28)
    return base-amp*s/1.8
ridges=[(ridge(1500,70,1),np.array([70,52,88])/255,0.55),
        (ridge(1600,60,2),np.array([44,32,62])/255,0.75),
        (ridge(1720,50,4),np.array([22,16,34])/255,0.95)]
masks=[]
yy=np.arange(H)[:,None]
for ry,col,op in ridges:
    m=np.clip((yy-ry[None,:])/2.0,0,1).astype(np.float32); masks.append((m,col,op))
# ---- 太陽（呼吸の円）
SX,SY=W/2,1080
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
D=np.sqrt((XX-SX)**2+(YY-SY)**2)
# ---- 光の粒
P=70
px=rng.random(P)*W; py=rng.random(P)*H; ps=rng.random(P)*2.5+1.2
pv=rng.random(P)*18+8; pph=rng.random(P)*6.28
spr=np.zeros((25,25),np.float32); sy_,sx_=np.mgrid[0:25,0:25]
spr=np.exp(-((sx_-12)**2+(sy_-12)**2)/(2*3.0**2)).astype(np.float32)
# ---- 文字（あらかじめ描いておく）
def text_img(lines,size,weight,spacing=1.6,color=(255,246,236)):
    f=font(weight,size)
    hs=int(size*spacing); h=hs*len(lines)+size
    im=Image.new('L',(W,h),0); d=ImageDraw.Draw(im)
    for i,l in enumerate(lines):
        bw=d.textlength(l,font=f); d.text(((W-bw)/2,i*hs),l,font=f,fill=255)
    a=np.asarray(im).astype(np.float32)/255
    glow=np.asarray(im.filter(ImageFilter.GaussianBlur(10))).astype(np.float32)/255
    return a,glow,np.array(color)/255
T_title=text_img(['朝の瞑想'],92,'300Light')
T_sub=text_img(['いっしょに、ゆっくり二回'],40,'300Light')
T_guides={k:text_img([k],64,'300Light') for k in ['吸って','とめて','吐いて']}
T_head=text_img(['今日のひとこと'],38,'400Regular',color=(255,226,200))
T_msg=text_img(['今日いちばん最初に','「ありがとう」を','言ってみよう'],62,'300Light',1.75)
def put(fr,T,y0,alpha):
    if alpha<=0.003: return
    a,g,c=T; h=a.shape[0]; reg=fr[y0:y0+h]
    reg+= (g[...,None]*0.35*alpha)*np.array([1,.8,.6])
    reg[:]=reg*(1-a[...,None]*alpha)+c*(a[...,None]*alpha)
# ---- 音：持続音＋シンギングボウル＋呼吸の音
SR=44100; tt=np.arange(int(SR*DUR))/SR
au=np.zeros_like(tt)
for f,a in [(110,.20),(164.81,.12),(220,.10),(277.18,.05),(329.63,.04)]:
    lfo=0.75+0.25*np.sin(2*np.pi*(0.05+f/5000)*tt+f)
    au+=a*lfo*np.sin(2*np.pi*f*tt)
au*=np.clip(tt/4,0,1)*np.clip((DUR-tt)/3,0,1)
def bowl(t0,f0=432/2,amp=.55):
    out=np.zeros_like(tt); m=tt>=t0; u=tt[m]-t0
    for r,a,dec in [(1,1,6),(2.76,.5,4),(5.4,.25,2.5),(8.9,.12,1.5)]:
        out[m]+=amp*a*np.exp(-u/dec)*np.sin(2*np.pi*f0*r*u)*(1+.3*np.sin(2*np.pi*1.7*u))*np.clip(u/0.01,0,1)
    return out
au+=bowl(0.4)+bowl(24.2)+bowl(4.0,288,.18)+bowl(14.0,288,.18)
nz=np.random.default_rng(1).standard_normal(len(tt))
Fz=np.fft.rfft(nz); fr_=np.fft.rfftfreq(len(tt),1/SR)
Fz*=np.exp(-((fr_-700)/500)**2); nz=np.fft.irfft(Fz,len(tt)); nz/=np.abs(nz).max()
env=np.zeros_like(tt)
for i,t in enumerate(tt[::441]):
    b,ph=breath(t); env[i*441:(i+1)*441]=(0.0 if ph is None or ph=='とめて' else (0.5+0.5*np.sin(np.pi*min(1,((t-B0)%CY)/4 if ph=='吸って' else ((t-B0)%CY-5)/5))))
env=np.convolve(env,np.ones(2000)/2000,'same')
au+=0.10*nz*env
au=au/np.abs(au).max()*0.8
wav=f"{TMP}/_med.wav"
with wave.open(wav,'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((au*32767).astype(np.int16).tobytes())
# ---- 描画
p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
   '-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','medium','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',OUT],stdin=subprocess.PIPE)
for n in range(N):
    t=n/FPS; dawnk=float(ease(t/26))
    fr=(G0*(1-dawnk)+G1*dawnk)
    fr=np.repeat(fr,W,axis=1).astype(np.float32)
    b,ph=breath(t)
    # 太陽：呼吸で大きさが変わる
    R=120+130*b
    rise=float(ease(t/4))
    core=np.clip((R-D)/3,0,1)*rise
    glow=np.exp(-np.maximum(D-R,0)/(90+80*b))*0.55*rise
    halo=np.exp(-(D/(600+200*b))**2)*0.25*rise
    sun=np.array([1.0,0.86,0.68])
    fr+= (halo+glow)[...,None]*np.array([1,.7,.5])
    fr=fr*(1-core[...,None]*0.9)+sun*core[...,None]*0.9
    # 吐くときに広がる波紋
    if ph=='吐いて':
        k=((t-B0)%CY-5)/5
        for j in range(3):
            rr=R+40+(k*600)+j*90; aa=(1-k)*0.18
            fr+=(np.exp(-((D-rr)/4)**2)*aa)[...,None]*np.array([1,.85,.7])
    # 山
    for m,col,op in masks:
        c=col*(0.7+0.5*dawnk)
        fr=fr*(1-m[...,None]*op)+c*(m[...,None]*op)
    # 光の粒
    for i in range(P):
        yv=(py[i]-pv[i]*t)%H; xv=px[i]+12*np.sin(t*0.4+pph[i])
        a=(0.35+0.35*np.sin(t*1.3+pph[i]))*ps[i]/3.7*min(1,t/2)
        x0,y0=int(xv)-12,int(yv)-12
        if 0<=x0<W-25 and 0<=y0<H-25:
            fr[y0:y0+25,x0:x0+25]+=(spr*a)[...,None]*np.array([1,.9,.75])
    # 文字
    put(fr,T_title,330,fade(t,0.6,1.8,3.0,3.9))
    put(fr,T_sub,500,fade(t,1.2,2.2,3.0,3.9))
    if ph:
        k=(t-B0)%CY; s,e={'吸って':(0,4),'とめて':(4,5),'吐いて':(5,10)}[ph]
        put(fr,T_guides[ph],1480-80,fade(k,s,s+.4,e-.4,e) if ph!='とめて' else fade(k,s,s+.2,e-.2,e))
    put(fr,T_head,300,fade(t,24.6,25.4,29.0,29.8))
    put(fr,T_msg,400,fade(t,25.2,26.4,29.0,29.8))
    fr*= min(1,t/1.0)*min(1,(DUR-t)/0.8)
    p.stdin.write((np.clip(fr,0,1)*255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); os.remove(wav)
