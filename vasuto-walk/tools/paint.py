# 絵に描き直す：向きに沿った筆致、彩度、にじみ
import numpy as np,cv2
def kuwahara(im,r=5,q=8,al=1.0,passes=1,n=8):
    """異方性クワハラ。im float32 HxWx3"""
    im=im.astype(np.float32); H,W=im.shape[:2]
    for _ in range(passes):
        g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); gx=cv2.Sobel(g,5,1,0,ksize=3); gy=cv2.Sobel(g,5,0,1,ksize=3); s=2.2
        E,F,G=[cv2.GaussianBlur(a,(0,0),s) for a in(gx*gx,gx*gy,gy*gy)]; d=np.sqrt((E-G)**2+4*F*F); l1=(E+G+d)/2; l2=(E+G-d)/2; th=np.arctan2(l1-E,F+1e-9)  # 流れ
        th=np.where(np.abs(F)<1e-9,np.where(E>G,np.pi/2,0),np.arctan2(l1-E,F)+np.pi/2); A=(l1-l2)/(l1+l2+1e-6); ex=np.clip((al+A)/al,1,2)
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32); acc=np.zeros_like(im); wt=np.zeros((H,W),np.float32); c,s_=np.cos(th).astype(np.float32),np.sin(th).astype(np.float32)
        for k in range(n):
            m=np.zeros_like(im); v=np.zeros_like(im); w=0
            for rr,aa in((0,0),(.45,-.25),(.45,.25),(.85,-.3),(.85,0),(.85,.3)):
                a=2*np.pi*(k+aa)/n; u=(np.cos(a)*rr*r*ex).astype(np.float32); t=(np.sin(a)*rr*r/ex).astype(np.float32); p=cv2.remap(im,xx+c*u-s_*t,yy+s_*u+c*t,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); g_=1-.4*rr; m+=p*g_; v+=p*p*g_; w+=g_
            m/=w; sd=np.sqrt(np.maximum(v/w-m*m,0)).sum(2); a=1/(1+(sd*8)**q*50+sd*30); acc+=m*a[...,None]; wt+=a
        im=acc/wt[...,None]
    return im
def exr(p):
    import OpenEXR
    ch={}
    for q in OpenEXR.File(p).parts:
        for k,c in q.channels.items(): ch[k.split('.',1)[1]]=c.pixels.astype(np.float32)
    return ch
def srgb(x): x=np.clip(x,0,None); return np.where(x<.0031,x*12.92,1.055*np.maximum(x,1e-6)**(1/2.4)-.055)
def lin(x): return np.where(x<.04045,x/12.92,((x+.055)/1.055)**2.4)
def tone(x,k=.30): return x*(1+x*k*.25)/(1+x*k)
def grade(s,sat=1.25,lift=(.045,.02,.075)):
    """s=sRGB(RGB)。影に紫、明るいところに暖かさ"""
    l=s.mean(2,keepdims=True); s=l+(s-l)*sat; sh=np.clip(1-l*2.2,0,1); return np.clip(s+sh*np.array(lift),0,1)
