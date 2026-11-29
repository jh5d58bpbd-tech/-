import numpy as np, subprocess, sys
from PIL import Image
W,H,FPS,DUR=1080,1920,30,8.0
N=int(FPS*DUR)
src=Image.open(sys.argv[1]).convert('RGBA').crop((40,40,3759,398))
LW=1000; LH=round(src.height*LW/src.width)
logo=np.asarray(src.resize((LW,LH),Image.LANCZOS)).astype(np.float32)/255
rgb,alpha=logo[...,:3],logo[...,3]
yy,xx=np.mgrid[0:LH,0:LW]
def near(c,tol=40):
    return (np.abs(logo[...,:3]*255-np.array(c)).sum(-1)<tol)
olive=near((102,118,22),60)|near((79,89,18),30)
teal=near((45,105,96),40); mint=near((205,220,130),60)
# teal square bbox
ty,tx=np.where(teal|mint); tb=(tx.min(),ty.min(),tx.max(),ty.max())
platec=np.array([13,5,9])/255
dplate=np.abs(rgb-platec).sum(-1); dol=np.abs(rgb-np.array([102,118,22])/255).sum(-1)
olive=(alpha>0.5)&(dol<dplate)&(xx>tb[2]+2)
sq=(xx>=tb[0])&(xx<=tb[2])&(yy>=tb[1])&(yy<=tb[3])
teal=sq&(np.abs(rgb-np.array([45,105,96])/255).sum(-1)<np.abs(rgb-np.array([205,220,130])/255).sum(-1))
mint=sq&~teal
# satin thread texture
def satin(angle_sum, period=5.0):
    ph=(xx*angle_sum[0]+yy*angle_sum[1])/period
    return 0.82+0.30*np.abs(np.sin(np.pi*ph))**0.6
tex=np.ones((LH,LW),np.float32)
tex[olive]=satin((1,0.6))[olive]
tex[mint]=satin((1,-0.6))[mint]
tex[teal]=satin((0.2,1),4.0)[teal]*0.97+0.03
rgb_t=np.clip(rgb*tex[...,None],0,1)
# stitch reveal times for olive letters
rng=np.random.default_rng(7)
stripe=np.floor((xx+yy*0.6)/6).astype(int)
jit=rng.random(stripe.max()+1)*0.10
x0=tb[2]+5; x1=LW-40
T0,T1=2.1,5.4
rev=T0+np.clip((xx-x0)/(x1-x0),0,1)*(T1-T0)+jit[stripe]
# background: charcoal knit rib
bx=np.arange(W)[None,:]; by=np.arange(H)[:,None]
rib=np.abs(np.sin(np.pi*bx/22))**0.5
loop=0.5+0.5*np.sin(np.pi*(by/14+np.abs(((bx%22)-11))/11))
base=(20+9*rib*(0.7+0.3*loop)).astype(np.float32)
vig=1-0.55*(((bx-W/2)/(W*0.75))**2+((by-H/2)/(H*0.6))**2)
bg=np.stack([base*vig*1.0,base*vig*0.97,base*vig*0.92],-1)/255
def ease(t): t=np.clip(t,0,1); return 1-(1-t)**3
def back(t):
    t=np.clip(t,0,1); c=1.9; return 1+(c+1)*(t-1)**3+c*(t-1)**2
plate=(alpha>0.5)&~(olive|teal|mint)
out=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
  '-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','slow','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
for f in range(N):
    t=f/FPS
    fr=bg*ease(t/0.9)
    # logo layer
    L=np.zeros((LH,LW,3),np.float32); A=np.zeros((LH,LW),np.float32)
    # plate expands from center
    pe=ease((t-0.6)/1.0); half=pe*LW/2
    pm=(np.abs(xx-LW/2)<=half)
    A=np.where(pm,alpha,0)*(t>0.6); L[:]=rgb_t
    L[sq|((xx>tb[2]+2)&(t<rev))]=platec
    # teal square pop
    s=back((t-1.5)/0.6)
    if t>1.5:
        cx,cy=(tb[0]+tb[2])/2,(tb[1]+tb[3])/2
        sx=(xx-cx)/max(s,1e-3)+cx; sy=(yy-cy)/max(s,1e-3)+cy
        ix=np.clip(sx.round().astype(int),0,LW-1); iy=np.clip(sy.round().astype(int),0,LH-1)
        inside=(sx>=tb[0])&(sx<=tb[2])&(sy>=tb[1])&(sy<=tb[3])
        m=sq[iy,ix]&inside
        L[m]=rgb_t[iy[m],ix[m]]
    # olive stitching
    vis=(xx>tb[2]+2)&(t>=rev)
    L[vis]=rgb_t[vis]
    # needle glow at front
    if T0<=t<=T1+0.15:
        fx=x0+(t-T0)/(T1-T0)*(x1-x0)
        g=np.exp(-((xx-fx)**2)/(2*9**2))*olive*(t<rev+0.12)*(t>=rev-0.05)
        L=L+g[...,None]*np.array([0.55,0.6,0.3])
    # sheen after complete
    sh=(t-6.0)/1.1
    if 0<sh<1:
        sx_=-200+sh*(LW+400)
        band=np.exp(-((xx+yy*0.5-sx_)**2)/(2*40**2))*0.22
        L=L+band[...,None]*(olive|mint)[...,None]
    # slow zoom
    z=1.0+0.035*ease((t-5.4)/2.6)
    lw,lh=int(LW*z),int(LH*z)
    img=np.dstack([np.clip(L,0,1),A])
    im=Image.fromarray((img*255).astype(np.uint8),'RGBA').resize((lw,lh),Image.BILINEAR)
    li=np.asarray(im).astype(np.float32)/255
    ox,oy=(W-lw)//2,(H-lh)//2
    # shadow
    sa=np.asarray(Image.fromarray((li[...,3]*255).astype(np.uint8)).resize((lw,lh))).astype(np.float32)/255
    reg=fr[oy+14:oy+14+lh,ox:ox+lw]; reg*=1-0.5*sa[...,None]
    reg=fr[oy:oy+lh,ox:ox+lw]; a=li[...,3:4]
    fr[oy:oy+lh,ox:ox+lw]=reg*(1-a)+li[...,:3]*a
    out.stdin.write((np.clip(fr,0,1)*255).astype(np.uint8).tobytes())
out.stdin.close(); out.wait()
