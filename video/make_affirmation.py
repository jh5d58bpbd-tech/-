# 朝のアファメーション：本人の朝日の写真を使った縦1080x1920・30秒・音つき
import numpy as np, subprocess, sys, wave, os
from PIL import Image, ImageOps, ImageDraw, ImageFont, ImageFilter
PHOTO,FONT_DIR,OUT=sys.argv[1],sys.argv[2],sys.argv[3]; TMP=os.path.dirname(os.path.abspath(OUT))
W,H,FPS,DUR=1080,1920,30,30.0; N=int(FPS*DUR)
src=ImageOps.exif_transpose(Image.open(PHOTO)).convert('RGB'); SW,SH=src.size
SUNX,SUNY=0.477*SW,0.775*SH
def ease(x): x=np.clip(x,0,1); return x*x*(3-2*x)
def fade(t,a,b,c,d): return float(ease((t-a)/(b-a))*(1-ease((t-c)/(d-c))))
# ---- 言葉（一人称・現在形。結果を約束しない言い方）
INTRO=(['朝のアファメーション'],['声に出して、いっしょに'])
AFF=[['わたしは、','今日という日を','自分で選んで生きている'],
     ['わたしは、','わたしのペースで','進んでいい'],
     ['今日のわたしは、','昨日より少しだけ','やさしくなれる'],
     ['いいことに','気づける目を','わたしは持っている']]
OUTRO=(['今日も、いい一日に。'],['保存して、毎朝ひとつ'])
T_IN,T_A,T_OUT=3.5,5.5,4.5
def font(w,s): return ImageFont.truetype(f"{FONT_DIR}/{w}/NotoSerifJP_{w}.ttf",s)
def text_layer(lines,size,weight,spacing=1.7):
    f=font(weight,size); hs=int(size*spacing); h=hs*len(lines)+size
    im=Image.new('L',(W,h),0); d=ImageDraw.Draw(im)
    for i,l in enumerate(lines):
        d.text(((W-d.textlength(l,font=f))/2,i*hs),l,font=f,fill=255)
    a=np.asarray(im).astype(np.float32)/255
    sh=np.asarray(im.filter(ImageFilter.GaussianBlur(14))).astype(np.float32)/255
    return a,np.clip(sh*1.6,0,1)
def put(fr,L,y0,al,color=(1.0,0.97,0.92)):
    if al<=0.003: return
    a,sh=L; h=a.shape[0]; reg=fr[y0:y0+h]
    reg*=1-(sh*0.45*al)[...,None]                     # 文字の下の柔らかい影
    reg[:]=reg*(1-(a*al)[...,None])+np.array(color)*(a*al)[...,None]
L_in=[text_layer(INTRO[0],80,'300Light'),text_layer(INTRO[1],40,'300Light')]
L_aff=[text_layer(l,70,'300Light') for l in AFF]
L_out=[text_layer(OUTRO[0],72,'300Light'),text_layer(OUTRO[1],36,'300Light')]
L_num=[text_layer([f'{i+1} / {len(AFF)}'],30,'300Light') for i in range(len(AFF))]
# ---- 光の粒（空の部分だけ）
rng=np.random.default_rng(5); P=45
px=rng.random(P)*W; py=rng.random(P)*1300; pv=rng.random(P)*14+6; pph=rng.random(P)*6.28; ps=rng.random(P)*0.8+0.4
g=np.mgrid[0:21,0:21]; spr=np.exp(-((g[0]-10)**2+(g[1]-10)**2)/(2*2.6**2)).astype(np.float32)
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
# ---- 音
SR=44100; tt=np.arange(int(SR*DUR))/SR; au=np.zeros_like(tt)
for f,a in [(98,.18),(146.83,.12),(196,.10),(246.94,.05),(293.66,.04)]:
    au+=a*(0.75+0.25*np.sin(2*np.pi*(0.04+f/6000)*tt+f))*np.sin(2*np.pi*f*tt)
au*=np.clip(tt/3,0,1)*np.clip((DUR-tt)/3,0,1)
def bowl(t0,f0,amp):
    o=np.zeros_like(tt); m=tt>=t0; u=tt[m]-t0
    for r,a,dec in [(1,1,6),(2.76,.5,4),(5.4,.25,2.5),(8.9,.12,1.5)]:
        o[m]+=amp*a*np.exp(-u/dec)*np.sin(2*np.pi*f0*r*u)*(1+.3*np.sin(2*np.pi*1.7*u))*np.clip(u/0.01,0,1)
    return o
au+=bowl(0.3,196,.5)
for i in range(len(AFF)): au+=bowl(T_IN+i*T_A+0.1,293.66,.16)
au+=bowl(T_IN+len(AFF)*T_A+0.1,196,.4)
au=au/np.abs(au).max()*0.8
wav=f"{TMP}/_aff.wav"
with wave.open(wav,'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((au*32767).astype(np.int16).tobytes())
p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
  '-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','medium','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',OUT],stdin=subprocess.PIPE)
for n in range(N):
    t=n/FPS; k=float(ease(t/DUR))
    # ゆっくり朝日へ寄る（Ken Burns）
    z=1.0+0.16*k; hs=SH/z; ws=hs*W/H
    cx=SUNX; cy=SH*0.5+(SUNY-SH*0.5)*0.35*k
    x0=np.clip(cx-ws/2,0,SW-ws); y0=np.clip(cy-hs/2,0,SH-hs)
    fr=np.asarray(src.resize((W,H),Image.BICUBIC,box=(x0,y0,x0+ws,y0+hs))).astype(np.float32)/255
    sx=(SUNX-x0)*W/ws; sy=(SUNY-y0)*H/hs
    # 朝日の光（ゆっくり呼吸するように明るさが揺れる）
    pulse=0.85+0.15*np.sin(2*np.pi*t/8)
    d2=(XX-sx)**2+(YY-sy)**2
    glow=np.exp(-d2/(2*(110*z)**2))*0.35+np.exp(-d2/(2*(420*z)**2))*0.12
    streak=np.exp(-((YY-sy)/(6*z))**2)*np.exp(-np.abs(XX-sx)/(380*z))*0.22
    fr+=((glow+streak)*pulse)[...,None]*np.array([1.0,0.72,0.38])
    # 光の粒（空だけ）
    for i in range(P):
        yv=(py[i]-pv[i]*t)%1300; xv=px[i]+10*np.sin(t*0.35+pph[i])
        a=(0.25+0.25*np.sin(t*1.2+pph[i]))*ps[i]*min(1,t/2)
        xi,yi=int(xv)-10,int(yv)-10
        if 0<=xi<W-21 and 0<=yi<H-21: fr[yi:yi+21,xi:xi+21]+=(spr*a)[...,None]*np.array([1,.88,.7])
    # 文字
    put(fr,L_in[0],560,fade(t,0.5,1.5,T_IN-0.8,T_IN-0.1))
    put(fr,L_in[1],720,fade(t,1.0,1.9,T_IN-0.8,T_IN-0.1))
    for i,L in enumerate(L_aff):
        s=T_IN+i*T_A; al=fade(t,s+0.2,s+1.2,s+T_A-0.9,s+T_A-0.1)
        put(fr,L_num[i],430,al*0.8); put(fr,L,520,al)
    s=T_IN+len(AFF)*T_A
    put(fr,L_out[0],600,fade(t,s+0.3,s+1.3,DUR-0.9,DUR-0.2))
    put(fr,L_out[1],760,fade(t,s+0.9,s+1.8,DUR-0.9,DUR-0.2))
    fr*=min(1,t/0.8)*min(1,(DUR-t)/0.6)
    p.stdin.write((np.clip(fr,0,1)*255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait(); os.remove(wav)
